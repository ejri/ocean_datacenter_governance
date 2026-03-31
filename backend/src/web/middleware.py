from __future__ import annotations

from contextvars import ContextVar
from uuid import uuid4

import structlog
from fastapi import Request
from opentelemetry import trace

request_id_var: ContextVar[str] = ContextVar("request_id", default="no-request-id")
log = structlog.get_logger()


async def add_request_id_middleware(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", str(uuid4()))
    token = request_id_var.set(request_id)
    structlog.contextvars.bind_contextvars(request_id=request_id)

    span = trace.get_current_span()
    if span.is_recording():
        span.set_attribute("request.id", request_id)
        span.set_attribute("http.user_agent", request.headers.get("User-Agent", ""))

    try:
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        log.info(
            "request_completed",
            method=request.method,
            path=request.url.path,
            status_code=response.status_code,
        )
        return response
    finally:
        request_id_var.reset(token)
        structlog.contextvars.clear_contextvars()
