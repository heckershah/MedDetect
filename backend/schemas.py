"""Pydantic models: the shape and rules of the data going in and out of the API."""
from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=60)
    email: EmailStr
    username: str = Field(..., min_length=3, max_length=20, pattern=r"^[A-Za-z0-9_]+$")
    password: str = Field(..., min_length=8, max_length=64)
    # There is no "role" field on purpose: nobody can register themselves as admin.

    @field_validator("full_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if len(value) < 2:
            raise ValueError("enter your full name")
        return value

    @field_validator("password")
    @classmethod
    def strong_password(cls, value: str) -> str:
        if not (any(c.islower() for c in value) and any(c.isupper() for c in value)
                and any(c.isdigit() for c in value)):
            raise ValueError("password needs a lowercase letter, an uppercase letter and a number")
        if len(value.encode()) > 72:
            raise ValueError("password is too long")
        return value


class UserOut(BaseModel):
    """What we send back about a user. The password hash is never included."""
    id: str
    full_name: str
    email: str
    username: str
    role: str
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class Candidate(BaseModel):
    name: str
    confidence: float


class PredictionOut(BaseModel):
    id: str
    user_id: str
    username: Optional[str] = None
    filename: str
    thumbnail: str
    model: str
    model_name: str
    model_version: str
    prediction: str
    confidence: float
    top: List[Candidate]
    low_confidence: bool
    threshold: float
    inference_ms: float
    created_at: datetime


class RoleUpdate(BaseModel):
    role: Literal["user", "admin"]
