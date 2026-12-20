"""All settings in one place. Values come from the .env file in the MedDetect folder."""
import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR.parent / ".env")

MONGODB_URI = os.getenv("MONGODB_URI", "").strip()
DATABASE_NAME = os.getenv("DATABASE_NAME", "MedDetect").strip()
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "").strip()
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256").strip()
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000").strip()
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000").strip()
LOW_CONFIDENCE_THRESHOLD = float(os.getenv("LOW_CONFIDENCE_THRESHOLD", "0.60"))

ML_DIR = BASE_DIR / "ml"        # trained models and class list
DATA_DIR = BASE_DIR / "data"    # test images (and raw / clean data if you add them)
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
PLACEHOLDER_PREFIX = "YOUR_"


def check_secret():
    """The JWT secret is mandatory: without it tokens could be forged."""
    if len(JWT_SECRET_KEY) < 32 or JWT_SECRET_KEY.startswith(PLACEHOLDER_PREFIX):
        raise RuntimeError(
            "JWT_SECRET_KEY is missing or too short. Copy .env.example to .env and set it to a "
            "random value of 32+ characters: python -c \"import secrets; print(secrets.token_hex(32))\"")


def mongo_uri_problem():
    """Returns a clear message when the connection string is missing or still a placeholder."""
    if not MONGODB_URI or MONGODB_URI.startswith(PLACEHOLDER_PREFIX):
        return ("MONGODB_URI is not set. Copy .env.example to .env and enter your MongoDB connection "
                "string (local default: mongodb://localhost:27017).")
    if not MONGODB_URI.startswith(("mongodb://", "mongodb+srv://")):
        return "MONGODB_URI is invalid: it must start with mongodb:// or mongodb+srv://"
    return None
