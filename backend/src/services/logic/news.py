from __future__ import annotations

import asyncio

import structlog

from src.domain.models import NewsArticle
from src.domain.protocols import NewsProvider

log = structlog.get_logger()

_PROVIDER_PRIORITY: dict[str, int] = {
    "gnews": 4,
    "newsapi": 3,
    "duckduckgo": 2,
    "rss": 1,
}


async def search_news(
    query: str,
    providers: list[NewsProvider],
    max_results_per_provider: int = 10,
    dedupe: bool = True,
    concurrency: int = 5,
    **kwargs: object,
) -> list[NewsArticle]:
    semaphore = asyncio.Semaphore(concurrency)

    async def _run(provider: NewsProvider) -> list[NewsArticle]:
        async with semaphore:
            try:
                results = await provider.search(
                    query=query,
                    max_results=max_results_per_provider,
                    **kwargs,
                )
                log.info(
                    "news_provider_success",
                    provider=provider.name,
                    count=len(results),
                )
                return results
            except Exception as exc:
                log.warning(
                    "news_provider_failed",
                    provider=provider.name,
                    error=str(exc),
                )
                return []

    nested = await asyncio.gather(*(_run(p) for p in providers))
    articles = [article for group in nested for article in group]

    if dedupe:
        articles = _dedupe(articles)

    articles.sort(key=_sort_key, reverse=True)
    return articles


def _dedupe(articles: list[NewsArticle]) -> list[NewsArticle]:
    seen: set[str] = set()
    unique: list[NewsArticle] = []
    for article in articles:
        key = (article.url or "").strip().lower()
        if not key:
            continue
        if key not in seen:
            seen.add(key)
            unique.append(article)
    return unique


def _sort_key(article: NewsArticle) -> tuple[str, int]:
    dt = article.published_at or ""
    weight = _PROVIDER_PRIORITY.get(article.provider, 0)
    return (dt, weight)
