import structlog
from fastapi import APIRouter, HTTPException

from src.services.chat_service import run_chat
from src.utils.schemas import ChatRequest, ChatResponse
from src.utils.settings import get_settings

log = structlog.get_logger()
router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    settings = get_settings()
    try:
        text = await run_chat(
            messages=request.messages,
            model=settings.anthropic_model,
            api_key=settings.anthropic_api_key,
        )
    except ValueError as exc:
        log.warning("chat_failed", error=str(exc))
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        log.warning("chat_failed", error=str(exc))
        raise HTTPException(status_code=502, detail="Upstream model service unavailable") from exc

    return ChatResponse(text=text)
