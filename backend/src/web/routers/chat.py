from __future__ import annotations

import structlog
from fastapi import APIRouter, HTTPException

from src.domain.models import ChatRequest, ChatResponse
from src.services.logic.chat import run_chat
from src.web.dependencies import ChunkRepoDep, EmbeddingServiceDep, SettingsDep

log = structlog.get_logger()
router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    settings: SettingsDep,
    chunk_repo: ChunkRepoDep,
    embedding_service: EmbeddingServiceDep,
) -> ChatResponse:
    try:
        text = await run_chat(
            messages=request.messages,
            model=settings.anthropic_model,
            api_key=settings.anthropic_api_key,
            chunk_repo=chunk_repo,
            embedding_service=embedding_service,
        )
    except ValueError as exc:
        log.warning("chat_value_error", error=str(exc))
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        log.warning("chat_upstream_error", error=str(exc))
        raise HTTPException(status_code=502, detail="Upstream model service unavailable") from exc

    return ChatResponse(text=text)
