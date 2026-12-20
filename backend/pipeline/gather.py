"""Stage 1 - Data gathering  (same logic as notebooks/01_preprocessing.ipynb, section 2).

Dataset: OGYEIv2 from Kaggle (https://www.kaggle.com/datasets/richardradli/ogyeiv2), 4,480 images.
Every image has a label file with one polygon (or box) per pill.

This module reads the raw dataset, checks every record with a Pydantic model, rejects and logs the
bad ones, and writes a versioned list of the accepted records to data/raw/.
The raw dataset itself is not part of this repository (download it from Kaggle first).

Run:  python -m pipeline.gather path/to/ogyeiv2
"""
import csv
import json
import logging
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Literal

from PIL import Image
from pydantic import BaseModel, Field, ValidationError, field_validator

import config

log = logging.getLogger("meddetect")
SPLIT_NAMES = {"train": "train", "valid": "val", "val": "val", "test": "test"}   # from the notebook
RAW_DIR = config.DATA_DIR / "raw"


def class_from_filename(stem: str) -> str:
    """'Advil_Ultra_Forte_s_003' -> 'advil_ultra_forte' (identical to the notebook)."""
    stem = re.sub(r"_[su]_\d+$", "", stem)
    return re.sub(r"_+", "_", re.sub(r"[^a-z0-9]+", "_", stem.lower())).strip("_")


class RawRecord(BaseModel):
    """One raw image and its labels. A record that breaks a rule is rejected."""
    split: Literal["train", "val", "test"]
    image_path: str
    class_name: str = Field(..., min_length=1)
    width: int = Field(..., gt=0)
    height: int = Field(..., gt=0)
    annotations: List[List[float]] = Field(..., min_length=1)   # an image without labels is rejected

    @field_validator("annotations")
    @classmethod
    def valid_coordinates(cls, lines):
        for line in lines:
            if len(line) < 4 or any(not 0 <= v <= 1 for v in line):
                raise ValueError("a label needs 4+ coordinates between 0 and 1")
        return lines


def _read_record(split: str, image_path: Path) -> RawRecord:
    label_path = image_path.parent.parent / "labels" / f"{image_path.stem}.txt"
    lines = label_path.read_text().splitlines() if label_path.exists() else []
    annotations = [[float(v) for v in line.split()[1:]] for line in lines if line.strip()]
    with Image.open(image_path) as image:
        width, height = image.size
    return RawRecord(split=split, image_path=str(image_path.resolve()),
                     class_name=class_from_filename(image_path.stem),
                     width=width, height=height, annotations=annotations)


def gather(source_dir) -> dict:
    """Validate the raw dataset in source_dir and save the accepted records. Returns a summary."""
    source = Path(source_dir)
    if not source.is_dir():
        raise FileNotFoundError(f"Raw dataset folder not found: {source}")
    accepted, rejected = [], []
    for folder in sorted(source.iterdir()):
        split = SPLIT_NAMES.get(folder.name.lower())
        if split is None or not (folder / "images").is_dir():
            continue
        for image_path in sorted((folder / "images").iterdir()):
            if image_path.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
                continue
            try:
                accepted.append(_read_record(split, image_path))
            except (ValidationError, ValueError, OSError) as error:
                reason = str(error).replace("\n", " ")[:300]
                log.warning("Rejected %s: %s", image_path.name, reason)
                rejected.append({"file": str(image_path), "reason": reason})
    if not accepted and not rejected:
        raise FileNotFoundError(f"No train/valid/test image folders inside {source}")

    RAW_DIR.mkdir(parents=True, exist_ok=True)
    version = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    (RAW_DIR / f"manifest_{version}.jsonl").write_text("".join(r.model_dump_json() + "\n" for r in accepted))
    with open(RAW_DIR / f"rejected_{version}.csv", "w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=["file", "reason"])
        writer.writeheader()
        writer.writerows(rejected)
    return {"version": version, "accepted": len(accepted), "rejected": len(rejected)}


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python -m pipeline.gather path/to/ogyeiv2")
    print(json.dumps(gather(sys.argv[1]), indent=1))
