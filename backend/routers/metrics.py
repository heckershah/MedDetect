"""Model evaluation results (historical, from MongoDB). Live user activity is in /predictions/stats."""
from fastapi import APIRouter, Depends

from dependencies import get_current_user, get_db
from exceptions import AppError
from models import DATASET, DEFAULT_MODEL, EXTRA_RESULTS, MODEL_CATALOGUE
from pipeline.model import registry

router = APIRouter(tags=["metrics"])


def clean(doc: dict) -> dict:
    doc = dict(doc)
    doc.pop("_id", None)
    return doc


@router.get("/metrics")
async def get_metrics(user: dict = Depends(get_current_user), db=Depends(get_db)):
    """Latest evaluation of the deployed model on the test set: scores, confusion matrix and ROC curve."""
    doc = await db.model_metrics.find_one({"model": DEFAULT_MODEL, "source": "live_evaluation"},
                                          sort=[("created_at", -1)])
    if not doc:
        raise AppError(404, "No evaluation stored yet. It is computed automatically after the first "
                            "start (about a minute). Reload this page soon, or run: python -m pipeline.evaluate")
    return clean(doc)


@router.get("/metrics/model-comparison")
async def model_comparison(db=Depends(get_db)):
    """Report results of both models. Public: it only holds the project's documented results."""
    models = []
    for key, info in MODEL_CATALOGUE.items():
        doc = await db.model_metrics.find_one({"model": key, "source": "training_report"})
        loaded = registry.models.get(key)
        models.append({"model": key, "model_name": info["name"], "recommended": info["recommended"],
                       "available": loaded is not None, "model_version": loaded.version if loaded else None,
                       "unavailable_reason": registry.unavailable.get(key),
                       "metrics": clean(doc)["metrics"] if doc else info["report"]})
    return {"models": models, "dataset": DATASET, "extra": EXTRA_RESULTS, "source": "Deep Learning project report"}
