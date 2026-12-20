"""The protected AI endpoint and the user's own prediction history."""
import base64
import hashlib
import io
import re
from collections import Counter
from datetime import datetime, timedelta, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from fastapi.concurrency import run_in_threadpool
from PIL import Image, ImageOps, UnidentifiedImageError

import config
from dependencies import get_current_user, get_db, log_activity, to_object_id
from exceptions import AppError
from models import DEFAULT_MODEL, MODEL_CATALOGUE
from pipeline.model import ModelUnavailable, registry
from schemas import PredictionOut

router = APIRouter(tags=["predictions"])
Image.MAX_IMAGE_PIXELS = 25_000_000      # protects the server against "decompression bombs"


def prediction_out(doc: dict) -> dict:
    return {**{k: v for k, v in doc.items() if k != "_id"}, "id": str(doc["_id"])}


async def read_image(upload: UploadFile) -> tuple[Image.Image, bytes]:
    """Checks size and format before the picture reaches the model."""
    data = await upload.read(config.MAX_UPLOAD_BYTES + 1)
    if len(data) > config.MAX_UPLOAD_BYTES:
        raise AppError(413, "Image is too large (maximum 5 MB)")
    try:
        image = Image.open(io.BytesIO(data))
        if image.format not in {"JPEG", "PNG"}:
            raise AppError(415, "Please upload a JPG or PNG image")
        return ImageOps.exif_transpose(image).convert("RGB"), data     # turns phone photos upright
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as error:
        raise AppError(400, "The file is not a readable image") from error


def make_thumbnail(image: Image.Image) -> str:
    """A tiny copy (about 3 KB) for the history page. The full photo is not stored."""
    small = image.copy()
    small.thumbnail((96, 96))
    buffer = io.BytesIO()
    small.save(buffer, format="JPEG", quality=80)
    return "data:image/jpeg;base64," + base64.b64encode(buffer.getvalue()).decode()


@router.post("/predict", response_model=PredictionOut, status_code=201)
async def predict(file: UploadFile = File(...), model: str = Form(DEFAULT_MODEL),
                  user: dict = Depends(get_current_user), db=Depends(get_db)):
    image, raw = await read_image(file)
    try:
        result = await run_in_threadpool(registry.predict, model, image, 3)
    except ModelUnavailable as error:
        raise AppError(503 if model in MODEL_CATALOGUE else 400, str(error)) from error
    top, loaded = result["top"], result["model"]
    record = {
        "user_id": str(user["_id"]), "username": user["username"],
        "filename": (file.filename or "photo.jpg")[:100], "content_type": file.content_type,
        "size_bytes": len(raw), "width": image.width, "height": image.height,   # image metadata
        "image_sha256": hashlib.sha256(raw).hexdigest(), "thumbnail": make_thumbnail(image),
        "model": loaded.key, "model_name": loaded.name, "model_version": loaded.version,
        "prediction": top[0]["name"], "confidence": top[0]["confidence"], "top": top,
        "low_confidence": top[0]["confidence"] < config.LOW_CONFIDENCE_THRESHOLD,
        "threshold": config.LOW_CONFIDENCE_THRESHOLD, "inference_ms": result["inference_ms"],
        "created_at": datetime.now(timezone.utc)}
    inserted = await db.predictions.insert_one(record)
    await log_activity(db, "predict", user, f"{loaded.key}: {top[0]['name']}")
    return {**record, "id": str(inserted.inserted_id)}


def summarize(docs: list, days: int = 30) -> dict:
    """Live statistics computed from real prediction records."""
    total = len(docs)
    today = datetime.now(timezone.utc).date()
    per_day = Counter(d["created_at"].date() for d in docs)
    bins = [0] * 10                                   # 0-10%, 10-20%, ... 90-100%
    for d in docs:
        bins[min(int(d["confidence"] * 10), 9)] += 1
    by_model = Counter(d["model"] for d in docs)
    return {
        "total_predictions": total,
        "average_confidence": round(sum(d["confidence"] for d in docs) / total, 4) if total else None,
        "low_confidence_count": sum(d["low_confidence"] for d in docs),
        "average_inference_ms": round(sum(d["inference_ms"] for d in docs) / total, 1) if total else None,
        "model_usage": [{"model": k, "model_name": MODEL_CATALOGUE.get(k, {}).get("name", k), "count": c}
                        for k, c in by_model.most_common()],
        "confidence_distribution": [{"range": f"{i * 10}-{i * 10 + 10}%", "count": c} for i, c in enumerate(bins)],
        "predictions_over_time": [{"date": str(today - timedelta(days=n)), "count": per_day.get(today - timedelta(days=n), 0)}
                                  for n in range(days - 1, -1, -1)],
    }


async def fetch_for_stats(db, query: dict) -> list:
    cursor = db.predictions.find(query, {"thumbnail": 0, "top": 0}).sort("created_at", -1).limit(5000)
    return await cursor.to_list(5000)


@router.get("/predictions/stats")
async def my_stats(user: dict = Depends(get_current_user), db=Depends(get_db)):
    """Statistics of the logged-in user's own predictions."""
    docs = await fetch_for_stats(db, {"user_id": str(user["_id"])})
    stats = summarize(docs)
    recent = await db.predictions.find({"user_id": str(user["_id"])}).sort("created_at", -1).limit(5).to_list(5)
    stats["recent"] = [prediction_out(d) for d in recent]
    return stats


@router.get("/predictions", response_model=list[PredictionOut])
async def list_predictions(search: str = Query("", max_length=60), model: str = Query("", max_length=30),
                           limit: int = Query(20, ge=1, le=100), skip: int = Query(0, ge=0),
                           user: dict = Depends(get_current_user), db=Depends(get_db)):
    query = {"user_id": str(user["_id"])}
    if search.strip():      # re.escape: the visitor's text is searched literally, never run as a pattern
        query["prediction"] = {"$regex": re.escape(search.strip().lower().replace(" ", "_")), "$options": "i"}
    if model:
        query["model"] = model
    cursor = db.predictions.find(query).sort("created_at", -1).skip(skip).limit(limit)
    return [prediction_out(d) for d in await cursor.to_list(limit)]


async def own_prediction(db, prediction_id: str, user: dict) -> dict:
    """A user can only reach their own records; another user's id gives 404."""
    doc = await db.predictions.find_one({"_id": to_object_id(prediction_id), "user_id": str(user["_id"])})
    if not doc:
        raise AppError(404, "Prediction not found")
    return doc


@router.get("/predictions/{prediction_id}", response_model=PredictionOut)
async def get_prediction(prediction_id: str, user: dict = Depends(get_current_user), db=Depends(get_db)):
    return prediction_out(await own_prediction(db, prediction_id, user))


@router.delete("/predictions/{prediction_id}")
async def delete_prediction(prediction_id: str, user: dict = Depends(get_current_user), db=Depends(get_db)):
    doc = await own_prediction(db, prediction_id, user)
    await db.predictions.delete_one({"_id": doc["_id"]})
    await log_activity(db, "delete_prediction", user, str(doc["_id"]))
    return {"success": True, "message": "Prediction deleted"}
