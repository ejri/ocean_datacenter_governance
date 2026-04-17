from __future__ import annotations

import structlog
from fastapi import APIRouter, HTTPException

from src.domain.models import NewsSearchRequest, NewsSearchResponse
from src.services.logic.news import search_news
from src.web.dependencies import NewsProvidersDep

log = structlog.get_logger()
router = APIRouter(prefix="/news", tags=["news"])


@router.post("/search", response_model=NewsSearchResponse)
async def news_search(
    request: NewsSearchRequest,
    providers: NewsProvidersDep,
) -> NewsSearchResponse:
    try:
        articles = await search_news(
            query=request.query,
            providers=providers,
            max_results_per_provider=request.max_results_per_provider,
            dedupe=request.dedupe,
            language=request.language,
            country=request.country,
            timelimit=request.timelimit,
        )
    except Exception as exc:
        log.warning("news_search_error", error=str(exc))
        raise HTTPException(status_code=502, detail="News search failed") from exc

    return NewsSearchResponse(results=articles, total=len(articles))
