"""Register, log in (OAuth2 password flow) and "who am I"."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm
from pymongo.errors import DuplicateKeyError

from auth import create_access_token, hash_password, verify_password
from dependencies import get_current_user, get_db, log_activity
from exceptions import AppError
from schemas import Token, UserOut, UserRegister

router = APIRouter(tags=["authentication"])


def user_out(user: dict) -> dict:
    """Only safe fields leave the server (never the password hash)."""
    return {"id": str(user["_id"]), "full_name": user["full_name"], "email": user["email"],
            "username": user["username"], "role": user["role"], "created_at": user["created_at"]}


@router.post("/register", response_model=UserOut, status_code=201)
async def register(data: UserRegister, db=Depends(get_db)):
    user = {"full_name": data.full_name, "email": data.email.lower(), "username": data.username.lower(),
            "password_hash": hash_password(data.password), "role": "user",   # new accounts are never admins
            "created_at": datetime.now(timezone.utc)}
    try:
        result = await db.users.insert_one(user)       # the unique indexes reject duplicates
    except DuplicateKeyError as error:
        raise AppError(409, "This username or email is already registered") from error
    user["_id"] = result.inserted_id
    await log_activity(db, "register", user)
    return user_out(user)


@router.post("/token", response_model=Token)
async def login(form: OAuth2PasswordRequestForm = Depends(), db=Depends(get_db)):
    """OAuth2 login form. The "username" box also accepts the email address."""
    name = form.username.strip().lower()
    user = await db.users.find_one({"$or": [{"username": name}, {"email": name}]})
    if not user or not verify_password(form.password, user["password_hash"]):
        await log_activity(db, "login_failed", None, f"attempt for '{name[:40]}'")
        raise AppError(401, "Incorrect username or password")    # same message in both cases
    await log_activity(db, "login", user)
    return {"access_token": create_access_token(str(user["_id"]), user["role"])}


@router.get("/users/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return user_out(user)
