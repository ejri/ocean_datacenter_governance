from contextvars import ContextVar
from uuid import uuid4

import structlog
from fastapi import Request

request_id_var: ContextVar[str] = ContextVar("request_id", default="no-request-id")


async def add_request_id_middleware(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", str(uuid4()))
    token = request_id_var.set(request_id)
    structlog.contextvars.bind_contextvars(request_id=request_id)
    try:
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response
    finally:
        request_id_var.reset(token)
        structlog.contextvars.clear_contextvars()
