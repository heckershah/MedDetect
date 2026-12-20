"""Stage 3 - Feature engineering  (same transformations as the notebooks).

Every image goes through the SAME steps that were used for training:
  1. pad to a square with black borders (keeps the pill's shape)
  2. resize to 224 x 224
  3. scale pixels from 0..255 to 0..1
  4. standardise each colour channel: (pixel - mean) / std
The mean and std come from each model's normalization file (EfficientNet-B0 uses the ImageNet
values, the Custom CNN uses the values measured on its training images).
Augmentation (rotation, zoom, brightness, contrast) is used only during training, in the notebooks.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

IMG_SIZE = 224


def make_square(image: Image.Image) -> Image.Image:
    """Steps 1 and 2. Identical to make_square() in the preprocessing notebook."""
    return ImageOps.pad(image, (IMG_SIZE, IMG_SIZE), color=(0, 0, 0))


def load_normalization(path: Path) -> dict:
    data = json.loads(Path(path).read_text())
    return {"mean": np.array(data["mean"], dtype=np.float32),
            "std": np.array(data["std"], dtype=np.float32)}


def preprocess(image: Image.Image, norm: dict) -> np.ndarray:
    """PIL image -> float32 array (3, 224, 224), ready for the model."""
    pixels = np.asarray(make_square(image.convert("RGB")), dtype=np.float32) / 255.0   # step 3
    pixels = (pixels - norm["mean"]) / norm["std"]                                     # step 4
    return np.ascontiguousarray(pixels.transpose(2, 0, 1))      # PyTorch wants channels first
