"""Admin only: users, all predictions, activity logs, statistics, model reload and the pipeline."""

from fastapi import APIRouter, Depends, Query
from fastapi.concurrency import run_in_threadpool

import config
from dependencies import get_db, log_activity, require_roles, to_object_id
from exceptions import AppError
from models import DATASET, DEFAULT_MODEL
from pipeline import clean, evaluate
from pipeline.model import registry
from routers.auth import user_out
from routers.predictions import fetch_for_stats, prediction_out, summarize
from schemas import PredictionOut, RoleUpdate, UserOut

# every route in this file requires the admin role (401 without a token, 403 for a normal user)
router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_roles("admin"))])
admin_only = require_roles("admin")

@router.get("/users", response_model=list[UserOut])
async def all_users(db=Depends(get_db)):
    return [user_out(u) for u in await db.users.find({}).sort("created_at", -1).to_list(500)]

@router.put("/users/{user_id}/role", response_model=UserOut)
async def change_role(user_id: str, change: RoleUpdate, admin: dict = Depends(admin_only), db=Depends(get_db)):
    oid = to_object_id(user_id)
    if str(oid) == str(admin["_id"]):
        raise AppError(400, "You cannot change your own role")
    if (await db.users.update_one({"_id": oid}, {"$set": {"role": change.role}})).matched_count == 0:
        raise AppError(404, "User not found")
    await log_activity(db, "change_role", admin, f"{user_id} -> {change.role}")
    return user_out(await db.users.find_one({"_id": oid}))


@router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin: dict = Depends(admin_only), db=Depends(get_db)):
    oid = to_object_id(user_id)
    if str(oid) == str(admin["_id"]):
        raise AppError(400, "You cannot delete your own account")
    if (await db.users.delete_one({"_id": oid})).deleted_count == 0:
        raise AppError(404, "User not found")
    await db.predictions.delete_many({"user_id": str(oid)})
    await log_activity(db, "delete_user", admin, user_id)
    return {"success": True, "message": "User and their predictions deleted"}

@router.get("/predictions", response_model=list[PredictionOut])
async def all_predictions(limit: int = Query(50, ge=1, le=200), skip: int = Query(0, ge=0), db=Depends(get_db)):
    docs = await db.predictions.find({}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [prediction_out(d) for d in docs]

@router.get("/logs")
async def activity_logs(limit: int = Query(50, ge=1, le=200), db=Depends(get_db)):
    docs = await db.activity_logs.find({}).sort("created_at", -1).limit(limit).to_list(limit)
    return [{**{k: v for k, v in d.items() if k != "_id"}, "id": str(d["_id"])} for d in docs]

@router.get("/stats")
async def admin_stats(db=Depends(get_db)):
    """System-wide live statistics from the real collections."""
    stats = summarize(await fetch_for_stats(db, {}))
    stats["total_users"] = await db.users.count_documents({})
    stats["total_admins"] = await db.users.count_documents({"role": "admin"})
    return stats

@router.post("/model/reload")
async def reload_models(admin: dict = Depends(admin_only), db=Depends(get_db)):
    """Loads the model files from backend/ml again (for example after adding the Custom CNN files)."""
    await run_in_threadpool(registry.load_all)
    await log_activity(db, "reload_models", admin)
    return {"success": True, "loaded": {k: m.version for k, m in registry.models.items()},
            "unavailable": registry.unavailable}

@router.get("/pipeline")
async def pipeline_status():
    """The five AI pipeline stages and what is available for each."""
    quality = await run_in_threadpool(clean.summarize_folder, config.DATA_DIR / "test")
    return {"stages": [
        {"stage": "gather", "module": "pipeline/gather.py", "status": "done in notebook 01",
         "detail": f"{DATASET['name']}: {DATASET['original_images']} images from Kaggle"},
        {"stage": "clean", "module": "pipeline/clean.py", "status": "done in notebook 01",
         "detail": f"{DATASET['images_after_preprocessing']} crops kept. Check of data/test: {quality}"},
        {"stage": "features", "module": "pipeline/features.py", "status": "active",
         "detail": "square padding, 224x224, scaling, standardisation"},
        {"stage": "model", "module": "pipeline/model.py", "status": "active",
         "detail": {k: m.version for k, m in registry.models.items()} | {"unavailable": registry.unavailable}},
        {"stage": "evaluate", "module": "pipeline/evaluate.py", "status": "active",
         "detail": "POST /admin/pipeline/evaluate recomputes the metrics on 672 test images"}]}

@router.post("/pipeline/evaluate")
async def run_evaluate(admin: dict = Depends(admin_only), db=Depends(get_db)):
    """Stage 5: predict the whole test set again and store the new metrics."""
    try:
        report = await run_in_threadpool(evaluate.run_evaluation, registry.get(DEFAULT_MODEL))
    except FileNotFoundError as error:
        raise AppError(404, "Test images not found in backend/data/test") from error
    await evaluate.store_evaluation(db, report)
    await log_activity(db, "evaluate", admin, f"accuracy {report['metrics']['accuracy']:.4f}")
    return {"model_version": report["model_version"], **report["metrics"]}
