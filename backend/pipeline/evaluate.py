"""Stage 5 - Evaluation on the held-out test set (672 images the model never trained on).

Computes accuracy, macro precision / recall / F1, the confusion matrix and the ROC curve from the
model's real predicted probabilities. Results are saved in the MongoDB collection model_metrics
(source "live_evaluation") together with the model version and time.

The historical numbers of the report are stored separately (source "training_report").

Run:  python -m pipeline.evaluate          (needs MongoDB running and .env filled in)
"""
import asyncio
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from PIL import Image
from sklearn.metrics import (accuracy_score, auc, confusion_matrix,
                             precision_recall_fscore_support, roc_auc_score, roc_curve)

import config
from models import MODEL_CATALOGUE
from pipeline import features

TEST_DIR = config.DATA_DIR / "test"      # test/<medicine name>/<image>.jpg


def compute_metrics(y_true: np.ndarray, probabilities: np.ndarray, class_names: list) -> dict:
    """All numbers the dashboard needs, from true labels and predicted probabilities."""
    labels = np.arange(len(class_names))
    y_pred = probabilities.argmax(1)
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true, y_pred, labels=labels, average="macro", zero_division=0)
    per_p, per_r, per_f, support = precision_recall_fscore_support(
        y_true, y_pred, labels=labels, zero_division=0)

    # ROC for many classes (one-vs-rest): the "micro" curve pools every (image, class) pair.
    one_hot = np.eye(len(class_names), dtype=int)[y_true]
    fpr, tpr, _ = roc_curve(one_hot.ravel(), probabilities.ravel())
    keep = np.unique(np.linspace(0, len(fpr) - 1, min(len(fpr), 200)).astype(int))
    present = np.unique(y_true)              # AUC needs at least one positive example per class
    macro_auc = float(np.mean([roc_auc_score(one_hot[:, i], probabilities[:, i]) for i in present]))

    return {
        "test_images": int(len(y_true)),
        "metrics": {"accuracy": float(accuracy_score(y_true, y_pred)), "precision": float(precision),
                    "recall": float(recall), "f1": float(f1),
                    "micro_auc": float(auc(fpr, tpr)), "macro_auc": macro_auc},
        "roc": {"fpr": [round(float(v), 6) for v in fpr[keep]], "tpr": [round(float(v), 6) for v in tpr[keep]]},
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=labels).tolist(),
        "labels": [str(n) for n in class_names],
        "per_class": [{"name": str(n), "precision": round(float(p), 4), "recall": round(float(r), 4),
                       "f1": round(float(f), 4), "images": int(s)}
                      for n, p, r, f, s in zip(class_names, per_p, per_r, per_f, support)],
    }


def run_evaluation(model, test_dir: Path = TEST_DIR, batch_size: int = 32) -> dict:
    """Predict every test image with the loaded model and compute the metrics (blocking, takes a while)."""
    files = sorted(test_dir.glob("*/*.jpg"))
    if not files:
        raise FileNotFoundError(f"No test images in {test_dir}")
    index = {name: i for i, name in enumerate(model.class_names)}
    y_true = np.array([index[f.parent.name] for f in files])
    probabilities = []
    for start in range(0, len(files), batch_size):
        batch = np.stack([features.preprocess(Image.open(f), model.norm) for f in files[start:start + batch_size]])
        probabilities.append(model.predict_proba(batch))
    report = compute_metrics(y_true, np.vstack(probabilities), model.class_names)
    report.update({"model": model.key, "model_name": model.name, "model_version": model.version,
                   "source": "live_evaluation", "created_at": datetime.now(timezone.utc)})
    return report


async def store_evaluation(db, report: dict):
    await db.model_metrics.insert_one(dict(report))


async def seed_report_results(db):
    """Stores the historical numbers of the report once (source "training_report")."""
    for key, info in MODEL_CATALOGUE.items():
        exists = await db.model_metrics.find_one({"model": key, "source": "training_report"})
        if not exists:
            await db.model_metrics.insert_one({
                "model": key, "model_name": info["name"], "model_version": "report",
                "source": "training_report", "metrics": dict(info["report"]),
                "created_at": datetime.now(timezone.utc)})


if __name__ == "__main__":
    import database
    from pipeline.model import registry

    async def main():
        client, db, problem = await database.connect()
        if problem:
            raise SystemExit(problem)
        registry.load_all()
        model = registry.get("efficientnet_b0")
        report = await asyncio.to_thread(run_evaluation, model)
        await store_evaluation(db, report)
        await seed_report_results(db)
        print({k: round(v, 4) for k, v in report["metrics"].items()})
        await client.close()

    asyncio.run(main())
