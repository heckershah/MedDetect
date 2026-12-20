"""Stage 4 - The models.

Loads the trained TorchScript models exported by the notebooks:
  EfficientNet-B0  ml/efficientnet_b0_torchscript.pt (+ efficientnet_b0_normalization.json)
  Custom CNN       ml/custom_cnn_torchscript.pt      (+ custom_cnn_normalization.json)   [optional]
Models are loaded ONCE at startup (see main.py) and kept in the global `registry`.
A model whose files are missing is reported as unavailable. Nothing is substituted.
"""
import hashlib
import json
import logging
import time

import numpy as np
import torch

import config
from models import MODEL_CATALOGUE
from pipeline import features

log = logging.getLogger("meddetect")


class ModelUnavailable(Exception):
    """The requested model has no trained files in backend/ml."""


class LoadedModel:
    def __init__(self, key, name, module, norm, version, class_names):
        self.key, self.name, self.module, self.norm = key, name, module, norm
        self.version, self.class_names = version, class_names

    def predict_proba(self, batch: np.ndarray) -> np.ndarray:
        """batch (N, 3, 224, 224) -> probabilities (N, number of classes)."""
        with torch.inference_mode():
            return self.module(torch.from_numpy(batch)).softmax(1).numpy()


class ModelRegistry:
    def __init__(self):
        self.models = {}          # key -> LoadedModel
        self.unavailable = {}     # key -> reason

    def load_all(self):
        """Loads every model whose files exist. Safe to call again (used by the admin reload)."""
        class_names = json.loads((config.ML_DIR / "class_names.json").read_text())
        models, unavailable = {}, {}
        for key, info in MODEL_CATALOGUE.items():
            files = {k: config.ML_DIR / v for k, v in info["artifacts"].items()}
            missing = [f.name for f in files.values() if not f.exists()]
            if missing:
                unavailable[key] = "Missing files in backend/ml: " + ", ".join(missing)
                continue
            try:
                module = torch.jit.load(str(files["torchscript"]), map_location="cpu").eval()
                norm = features.load_normalization(files["normalization"])
                with torch.inference_mode():       # check that the output matches the class list
                    outputs = module(torch.zeros(1, 3, features.IMG_SIZE, features.IMG_SIZE)).shape[1]
                if outputs != len(class_names):
                    raise ValueError(f"model has {outputs} outputs but class_names.json has {len(class_names)}")
                digest = hashlib.sha256(files["torchscript"].read_bytes()).hexdigest()[:8]
                models[key] = LoadedModel(key, info["name"], module, norm,
                                          f"{key.replace('_', '-')}-{digest}", class_names)
            except Exception as error:             # a broken file must not stop the whole API
                log.error("Could not load %s: %s", key, error)
                unavailable[key] = f"Could not load the model: {error}"
        self.models, self.unavailable = models, unavailable
        self.class_names = class_names

    def get(self, key: str) -> LoadedModel:
        if key not in MODEL_CATALOGUE:
            raise ModelUnavailable(f"Unknown model '{key}'")
        if key not in self.models:
            raise ModelUnavailable(self.unavailable.get(key, "Model is not loaded"))
        return self.models[key]

    def predict(self, key: str, image, top: int = 3) -> dict:
        """One PIL image -> the best `top` medicines and the measured inference time."""
        model = self.get(key)
        start = time.perf_counter()
        batch = features.preprocess(image, model.norm)[None]
        probabilities = model.predict_proba(batch)[0]
        elapsed = (time.perf_counter() - start) * 1000
        best = np.argsort(probabilities)[::-1][:top]
        return {"model": model,
                "top": [{"name": model.class_names[i], "confidence": float(probabilities[i])} for i in best],
                "inference_ms": round(elapsed, 1)}


registry = ModelRegistry()   # the single shared instance
