"""The two models of the project and their documented results.

The numbers below are copied from the Deep Learning project report (they are HISTORICAL results,
produced by the training notebooks). They are not live statistics of this web application.
Files named in "artifacts" are produced by the training notebooks (section "model_files" at the end).
"""

DATASET = {
    "name": "OGYEIv2",
    "source_url": "https://www.kaggle.com/datasets/richardradli/ogyeiv2",
    "original_images": 4480,
    "images_after_preprocessing": 4206,
    "classes": 112,
    "image_size": 224,
    "split": {"train": 2862, "validation": 672, "test": 672},
}

MODEL_CATALOGUE = {
    "efficientnet_b0": {
        "name": "EfficientNet-B0",
        "recommended": True,
        "notebook": "notebooks/03_efficientnet_b0.ipynb",
        "artifacts": {"torchscript": "efficientnet_b0_torchscript.pt",
                      "normalization": "efficientnet_b0_normalization.json"},
        "report": {"accuracy": 0.9866, "precision": 0.9900, "recall": 0.9866, "f1": 0.9861,
                   "parameters": 4151020, "gmacs": 0.39, "epochs": 30, "training_time_s": 260},
    },
    "custom_cnn": {
        "name": "Custom CNN",
        "recommended": False,
        "notebook": "notebooks/02_custom_cnn.ipynb",
        "artifacts": {"torchscript": "custom_cnn_torchscript.pt",
                      "normalization": "custom_cnn_normalization.json"},
        "report": {"accuracy": 0.8051, "precision": 0.8173, "recall": 0.8051, "f1": 0.7960,
                   "parameters": 2382672, "gmacs": 2.82, "epochs": 50, "training_time_s": 448},
    },
}
DEFAULT_MODEL = "efficientnet_b0"

# Other documented results (report)
EXTRA_RESULTS = {"gpu_vs_cpu_speedup": 39.2, "custom_cnn_strong_augmentation_accuracy": 0.5342}
