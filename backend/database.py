"""MongoDB connection (PyMongo Async) and collection setup.

Collections: users, predictions, model_metrics, activity_logs.
"""
import logging

from pymongo import ASCENDING, DESCENDING, AsyncMongoClient
from pymongo.errors import CollectionInvalid, PyMongoError

import config

log = logging.getLogger("meddetect")

# Rules MongoDB itself enforces for new user documents (the API validates them with Pydantic too)
USER_VALIDATOR = {"$jsonSchema": {
    "bsonType": "object",
    "required": ["full_name", "email", "username", "password_hash", "role", "created_at"],
    "properties": {"role": {"enum": ["user", "admin"]}}}}


async def connect():
    """Returns (client, db, error_message). Never raises: the API reports the problem instead."""
    problem = config.mongo_uri_problem()
    if problem:
        return None, None, problem
    try:
        client = AsyncMongoClient(config.MONGODB_URI, serverSelectionTimeoutMS=4000, tz_aware=True)
        await client.admin.command("ping")          # fails fast if the server is not running
        db = client[config.DATABASE_NAME]
        await init_collections(db)
        return client, db, None
    except PyMongoError as error:
        log.error("MongoDB connection failed: %s", error)
        return None, None, ("Cannot connect to MongoDB. Is MongoDB Community Server running, and is "
                            "MONGODB_URI in .env correct?")


async def init_collections(db):
    try:
        await db.create_collection("users", validator=USER_VALIDATOR)
    except CollectionInvalid:
        pass                                          # already exists
    await db.users.create_index([("username", ASCENDING)], unique=True)
    await db.users.create_index([("email", ASCENDING)], unique=True)
    await db.predictions.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
    await db.predictions.create_index([("created_at", DESCENDING)])
    await db.model_metrics.create_index([("model", ASCENDING), ("source", ASCENDING), ("created_at", DESCENDING)])
    await db.activity_logs.create_index([("created_at", DESCENDING)])
