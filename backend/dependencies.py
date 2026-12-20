"""Shared FastAPI dependencies: the database, the current user and role checks."""
import jwt
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import Depends, Request
from fastapi.security import OAuth2PasswordBearer

import auth
from exceptions import AppError

# Reads the "Authorization: Bearer <token>" header. A missing token gives 401 automatically.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")


def get_db(request: Request):
    """The MongoDB database, or a clear 503 error when the connection failed at startup."""
    db = request.app.state.db
    if db is None:
        raise AppError(503, request.app.state.db_error or "The database is not available")
    return db


def to_object_id(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError) as error:
        raise AppError(400, "Invalid id") from error


async def get_current_user(token: str = Depends(oauth2_scheme), db=Depends(get_db)) -> dict:
    """Checks the token, then loads the user. Rejects missing, invalid and expired tokens (401)."""
    try:
        payload = auth.decode_token(token)
        user_id = ObjectId(payload["sub"])
    except (jwt.PyJWTError, InvalidId, TypeError, KeyError) as error:
        raise AppError(401, "Invalid or expired token. Please log in again.") from error
    user = await db.users.find_one({"_id": user_id})
    if user is None:
        raise AppError(401, "This account no longer exists")
    return user


def require_roles(*allowed: str):
    """Role-based access control: Depends(require_roles("admin")). Wrong role gives 403."""

    async def checker(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] not in allowed:       # the role comes from the database, not from the token
            raise AppError(403, "You do not have permission to do this")
        return user

    return checker


async def log_activity(db, action: str, user: dict | None = None, detail: str = ""):
    """Writes one line to the activity_logs collection."""
    from datetime import datetime, timezone
    await db.activity_logs.insert_one({
        "action": action, "detail": detail[:200],
        "user_id": str(user["_id"]) if user else None,
        "username": user["username"] if user else None,
        "created_at": datetime.now(timezone.utc)})
