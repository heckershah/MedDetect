"""FastAPI entry point.   Run:  uvicorn main:app --reload      then open http://localhost:8000/docs"""
import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import config
import database
from exceptions import register_handlers
from models import DEFAULT_MODEL
from pipeline import evaluate
from pipeline.model import registry
from routers import admin, auth, metrics, predictions

logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(message)s")
log = logging.getLogger("meddetect")


async def evaluate_if_missing(db):
    """First start: compute the evaluation once, in the background, so the metrics page has data."""
    try:
        if await db.model_metrics.find_one({"model": DEFAULT_MODEL, "source": "live_evaluation"}):
            return
        log.info("No stored evaluation yet: evaluating the test set in the background...")
        report = await asyncio.to_thread(evaluate.run_evaluation, registry.get(DEFAULT_MODEL))
        await evaluate.store_evaluation(db, report)
        log.info("Evaluation stored: accuracy %.4f", report["metrics"]["accuracy"])
    except Exception as error:
        log.error("Automatic evaluation failed: %s", error)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Runs once at startup: checks settings, loads the models, connects to MongoDB."""
    config.check_secret()
    await asyncio.to_thread(registry.load_all)            # the models are loaded only once
    for key, reason in registry.unavailable.items():
        log.warning("Model %s is NOT available. %s", key, reason)
    log.info("Models loaded: %s", {k: m.version for k, m in registry.models.items()})

    client, db, problem = await database.connect()
    app.state.db, app.state.db_error = db, problem
    task = None
    if db is None:
        log.error("DATABASE PROBLEM: %s", problem)
    else:
        log.info("Connected to MongoDB database '%s'", config.DATABASE_NAME)
        await evaluate.seed_report_results(db)
        task = asyncio.create_task(evaluate_if_missing(db))
    yield
    if task:
        task.cancel()
    if client:
        await client.close()


app = FastAPI(title="MedDetect API", lifespan=lifespan)

# only our own frontend may call the API from a browser
app.add_middleware(CORSMiddleware, allow_origins=[config.FRONTEND_URL],
                   allow_methods=["GET", "POST", "PUT", "DELETE"],
                   allow_headers=["Authorization", "Content-Type"])
register_handlers(app)
for module in (auth, predictions, metrics, admin):
    app.include_router(module.router)


@app.get("/", tags=["health"])
async def health():
    db_ok = app.state.db is not None
    return {"status": "ok" if db_ok else "database unavailable", "database": app.state.db_error,
            "models": {k: m.version for k, m in registry.models.items()},
            "unavailable_models": registry.unavailable}
