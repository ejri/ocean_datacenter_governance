from __future__ import annotations

import structlog
from elasticsearch import AsyncElasticsearch
from fastapi import APIRouter, Request

from src.infra.docling import DoclingServiceClient

log = structlog.get_logger()
router = APIRouter(prefix="/health", tags=["health"])


@router.get("/")
async def health_check(request: Request) -> dict[str, str]:
    result: dict[str, str] = {"status": "ok"}

    es_client: AsyncElasticsearch | None = getattr(request.app.state, "es_client", None)
    if es_client is not None:
        try:
            result["elasticsearch"] = "connected" if await es_client.ping() else "disconnected"
        except Exception:
            result["elasticsearch"] = "disconnected"
    else:
        result["elasticsearch"] = "not_configured"

    docling_client: DoclingServiceClient | None = getattr(request.app.state, "docling_client", None)
    if docling_client is not None:
        result["docling_service"] = "connected" if await docling_client.ping() else "disconnected"
    else:
        result["docling_service"] = "not_configured"

    return result
