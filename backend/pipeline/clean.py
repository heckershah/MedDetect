"""Stage 2 - Data cleaning  (same logic and settings as notebooks/01_preprocessing.ipynb, sections 2-4).

Steps of the notebook, in order:
  1. crop every labelled pill (bounding box + 15% margin) and pad it to a 224 x 224 square
  2. drop crops smaller than MIN_SIDE and blank crops (very low contrast)
  3. drop exact duplicates (the copy in test is kept first, then val, then train)
  4. drop TRAIN images that nearly copy a val/test image of the same class (stops data leaking)
Result: 4,480 original images -> 4,206 crops (2,862 train / 672 validation / 672 test).

Two ways to use this file:
  clean()                  runs the steps on the manifest made by gather.py (needs the raw dataset)
  summarize_folder(path)   checks a folder that is ALREADY cleaned (works with data/test) and
                           reports blanks, exact duplicates and brightness outliers (IQR rule).
                           Outliers are reported, not removed: pill brightness varies naturally and
                           the model was trained with these images.

Run:  python -m pipeline.clean            (raw data)
      python -m pipeline.clean --check    (check data/test)
"""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import config
from pipeline.features import IMG_SIZE, make_square
from pipeline.gather import RAW_DIR

PAD = 0.15        # margin around the pill
MIN_SIDE = 20     # smaller crops are dropped
MIN_STD = 3.0     # blank images are dropped
NEAR_DUP = 2      # hash bits that may differ for "the same picture"
CLEAN_DIR = config.DATA_DIR / "clean"


def difference_hash(array) -> int:
    """64-bit fingerprint: similar pictures get similar fingerprints (same as the notebook's dhash)."""
    small = np.asarray(Image.fromarray(array).convert("L").resize((9, 8)), dtype=np.int16)
    return int("".join("1" if b else "0" for b in (small[:, 1:] > small[:, :-1]).flatten()), 2)


def crop_pill(image, points):
    """Square crop around one label (box or polygon). None if the pill is too small."""
    width, height = image.size
    v = np.array(points, dtype=float)
    if len(v) == 4:                                  # box: centre x, centre y, width, height
        cx, cy, w, h = v
        x0, x1 = (cx - w / 2) * width, (cx + w / 2) * width
        y0, y1 = (cy - h / 2) * height, (cy + h / 2) * height
    else:                                            # polygon: x1 y1 x2 y2 ...
        xy = v[: len(v) // 2 * 2].reshape(-1, 2)
        x0, y0 = xy.min(0) * [width, height]
        x1, y1 = xy.max(0) * [width, height]
    if min(x1 - x0, y1 - y0) < MIN_SIDE:
        return None
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    half = max(x1 - x0, y1 - y0) * (1 + PAD) / 2
    box = (max(cx - half, 0), max(cy - half, 0), min(cx + half, width), min(cy + half, height))
    return np.asarray(make_square(image.crop(box)), dtype=np.uint8)


def clean() -> dict:
    manifests = sorted(RAW_DIR.glob("manifest_*.jsonl"))
    if not manifests:
        raise FileNotFoundError("Run the gather stage first")
    raw = [json.loads(line) for line in manifests[-1].read_text().splitlines()]

    records, too_small = [], 0
    for item in raw:                                                   # 1. crop
        image = Image.open(item["image_path"]).convert("RGB")
        stem = Path(item["image_path"]).stem
        for number, points in enumerate(item["annotations"]):
            array = crop_pill(image, points)
            if array is None:
                too_small += 1
                continue
            records.append({"array": array, "split": item["split"], "class_name": item["class_name"],
                            "stem": f"{stem}_{number}", "md5": hashlib.md5(array.tobytes()).hexdigest(),
                            "hash": difference_hash(array), "std": float(array.std())})
    report = {"crops_before": len(records) + too_small, "too_small_removed": too_small}

    before = len(records)                                              # 2. blank
    records = [r for r in records if r["std"] >= MIN_STD]
    report["blank_removed"] = before - len(records)

    order, seen, unique = {"test": 0, "val": 1, "train": 2}, set(), []  # 3. exact duplicates
    for r in sorted(records, key=lambda r: order[r["split"]]):
        if r["md5"] not in seen:
            seen.add(r["md5"])
            unique.append(r)
    report["duplicates_removed"] = len(records) - len(unique)
    records = unique

    eval_hashes = {}                                                   # 4. near duplicates (train only)
    for r in records:
        if r["split"] != "train":
            eval_hashes.setdefault(r["class_name"], []).append(r["hash"])
    before = len(records)
    records = [r for r in records if r["split"] != "train" or not any(
        bin(r["hash"] ^ h).count("1") <= NEAR_DUP for h in eval_hashes.get(r["class_name"], []))]
    report["near_duplicates_removed"] = before - len(records)
    report["crops_after"] = len(records)

    for r in records:                                                  # save as <split>/<class>/<name>.jpg
        folder = CLEAN_DIR / r["split"] / r["class_name"]
        folder.mkdir(parents=True, exist_ok=True)
        Image.fromarray(r["array"]).save(folder / f"{r['stem']}.jpg", quality=95)
    (CLEAN_DIR / "report.json").write_text(json.dumps(report, indent=1))
    return report


def summarize_folder(folder) -> dict:
    """Quality report for an already cleaned folder: <folder>/<class>/*.jpg"""
    files = sorted(Path(folder).glob("*/*.jpg"))
    if not files:
        raise FileNotFoundError(f"No images in {folder}")
    hashes, brightness, blank, wrong_size = set(), [], 0, 0
    duplicates = 0
    for f in files:
        with Image.open(f) as image:
            array = np.asarray(image.convert("RGB"), dtype=np.uint8)
        wrong_size += array.shape[:2] != (IMG_SIZE, IMG_SIZE)
        blank += array.std() < MIN_STD
        digest = hashlib.md5(array.tobytes()).hexdigest()
        duplicates += digest in hashes
        hashes.add(digest)
        brightness.append(float(array.mean()))
    q1, q3 = np.percentile(brightness, [25, 75])
    low, high = q1 - 1.5 * (q3 - q1), q3 + 1.5 * (q3 - q1)
    outliers = sum(b < low or b > high for b in brightness)
    return {"images": len(files), "classes": len({f.parent.name for f in files}),
            "wrong_size": int(wrong_size), "blank": int(blank), "exact_duplicates": int(duplicates),
            "brightness_outliers_iqr": int(outliers), "outliers_removed": 0,
            "note": "Outliers are reported but kept (see module docstring)."}


if __name__ == "__main__":
    if "--check" in sys.argv:
        print(json.dumps(summarize_folder(config.DATA_DIR / "test"), indent=1))
    else:
        print(json.dumps(clean(), indent=1))
