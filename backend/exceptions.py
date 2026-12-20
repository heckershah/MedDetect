"""Custom exception and handlers, so every error has the same JSON shape:
{"success": false, "message": "..."}
"""
import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class AppError(Exception):
    """Raise this for an expected problem, with the HTTP status to send back."""

    def __init__(self, status_code: int, message: str):
        self.status_code = status_code
        self.message = message
        super().__init__(message)


def _reply(status_code, message, headers=None, **extra):
    return JSONResponse(status_code=status_code, headers=headers,
                        content={"success": False, "message": message, **extra})


def register_handlers(app: FastAPI):
    @app.exception_handler(AppError)
    async def app_error(request: Request, exc: AppError):
        return _reply(exc.status_code, exc.message)

    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, exc: StarletteHTTPException):
        return _reply(exc.status_code, str(exc.detail), headers=exc.headers)

    @app.exception_handler(RequestValidationError)
    async def validation_error(request: Request, exc: RequestValidationError):
        errors = [{"field": str(e["loc"][-1]), "message": e["msg"]} for e in exc.errors()]
        return _reply(422, "; ".join(f"{e['field']}: {e['message']}" for e in errors), errors=errors)

    @app.exception_handler(Exception)
    async def unexpected_error(request: Request, exc: Exception):
        logging.getLogger("meddetect").exception("Unhandled error")   # details stay in the server log
        return _reply(500, "Something went wrong on the server")
