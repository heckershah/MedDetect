"""Password hashing and JWT tokens."""
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

import config


def hash_password(password: str) -> str:
    """bcrypt adds a random salt, so equal passwords get different hashes."""
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    raw = password.encode()
    if len(raw) > 72:                      # bcrypt limit; such a password is never accepted
        return False
    return bcrypt.checkpw(raw, hashed.encode())


def create_access_token(user_id: str, role: str) -> str:
    """Short-lived signed token holding the user id, role and expiry time."""
    expires = datetime.now(timezone.utc) + timedelta(minutes=config.ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode({"sub": user_id, "role": role, "exp": expires},
                      config.JWT_SECRET_KEY, algorithm=config.JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    """Raises jwt.PyJWTError if the token is invalid, changed or expired."""
    return jwt.decode(token, config.JWT_SECRET_KEY, algorithms=[config.JWT_ALGORITHM],
                      options={"require": ["exp", "sub"]})
