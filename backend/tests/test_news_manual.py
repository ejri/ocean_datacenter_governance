#!/usr/bin/env python3
"""Manual test script for the news search feature.

Run from the backend directory with the virtualenv activated:

    python tests/test_news_manual.py

No external services (Elasticsearch, docling, etc.) are required.
Providers that need API keys will silently return empty results when
keys are absent — only DuckDuckGo and RSS work without keys.
"""
from __future__ import annotations

import asyncio
import json

from src.domain.models import NewsArticle
from src.infra.news import (
    DuckDuckGoNewsProvider,
    GNewsProvider,
    NewsAPIProvider,
    RSSNewsProvider,
)
from src.services.logic.news import search_news


def _print_articles(label: str, articles: list[NewsArticle]) -> None:
    print(f"\n{'=' * 80}")
    print(f" {label}  ({len(articles)} results)")
    print("=" * 80)
    for i, a in enumerate(articles, 1):
        print(f"\n  [{i}] [{a.provider}] {a.source}")
        print(f"      {a.title}")
        print(f"      {a.url}")
        print(f"      published: {a.published_at}")
        if a.snippet:
            print(f"      snippet:   {a.snippet[:120]}...")
    print()


async def test_single_provider_duckduckgo() -> None:
    """Search via DuckDuckGo only (no API key needed)."""
    provider = DuckDuckGoNewsProvider(timeout=15)
    try:
        results = await provider.search("ocean data center regulations", max_results=5)
        _print_articles("DuckDuckGo provider", results)
    except Exception as exc:
        print(f"\n[SKIP] DuckDuckGo — {exc}")


async def test_single_provider_rss() -> None:
    """Search via RSS feeds only (no API key needed)."""
    provider = RSSNewsProvider(timeout=15)
    try:
        results = await provider.search("ocean", max_results=5)
        _print_articles("RSS provider", results)
    except Exception as exc:
        print(f"\n[SKIP] RSS — {exc}")


async def test_single_provider_gnews() -> None:
    """Search via GNews (requires GNEWS_API_KEY env var)."""
    provider = GNewsProvider(timeout=15)
    if not provider.api_key:
        print("\n[SKIP] GNews — GNEWS_API_KEY not set")
        return
    results = await provider.search("data center thermal discharge", max_results=5)
    _print_articles("GNews provider", results)


async def test_single_provider_newsapi() -> None:
    """Search via NewsAPI (requires NEWSAPI_KEY env var)."""
    provider = NewsAPIProvider(timeout=15)
    if not provider.api_key:
        print("\n[SKIP] NewsAPI — NEWSAPI_KEY not set")
        return
    results = await provider.search("data center thermal discharge", max_results=5)
    _print_articles("NewsAPI provider", results)


async def test_orchestrated_search() -> None:
    """Run all providers through the service-layer orchestrator."""
    providers = [
        DuckDuckGoNewsProvider(timeout=15),
        GNewsProvider(timeout=15),
        NewsAPIProvider(timeout=15),
        RSSNewsProvider(timeout=15),
    ]
    try:
        results = await search_news(
            query="ocean data center environmental impact",
            providers=providers,
            max_results_per_provider=5,
            dedupe=True,
            language="en",
            timelimit="m",
        )
        _print_articles("Orchestrated search (all providers)", results)
    except Exception as exc:
        print(f"\n[SKIP] Orchestrated search — {exc}")


async def test_dedupe_logic() -> None:
    """Verify deduplication removes articles with the same URL."""

    class FakeProviderA:
        name = "fake_a"

        async def search(self, query: str, max_results: int = 10, **kwargs: object) -> list[NewsArticle]:
            return [
                NewsArticle(title="Shared Article", url="https://example.com/article-1", provider=self.name, query=query),
                NewsArticle(title="Unique A", url="https://example.com/unique-a", provider=self.name, query=query),
            ]

    class FakeProviderB:
        name = "fake_b"

        async def search(self, query: str, max_results: int = 10, **kwargs: object) -> list[NewsArticle]:
            return [
                NewsArticle(title="Shared Article (dup)", url="https://example.com/article-1", provider=self.name, query=query),
                NewsArticle(title="Unique B", url="https://example.com/unique-b", provider=self.name, query=query),
            ]

    results = await search_news(
        query="test",
        providers=[FakeProviderA(), FakeProviderB()],
        dedupe=True,
    )
    urls = [a.url for a in results]
    assert len(urls) == 3, f"Expected 3 unique articles, got {len(urls)}: {urls}"
    assert len(set(urls)) == 3, f"Duplicates remain: {urls}"
    print("\n[PASS] Dedupe logic: 4 input articles → 3 unique")


async def test_failing_provider_resilience() -> None:
    """Ensure one failing provider does not crash the entire search."""

    class BrokenProvider:
        name = "broken"

        async def search(self, query: str, max_results: int = 10, **kwargs: object) -> list[NewsArticle]:
            raise RuntimeError("Simulated provider failure")

    class GoodProvider:
        name = "good"

        async def search(self, query: str, max_results: int = 10, **kwargs: object) -> list[NewsArticle]:
            return [NewsArticle(title="Works", url="https://example.com/ok", provider=self.name, query=query)]

    results = await search_news(
        query="test",
        providers=[BrokenProvider(), GoodProvider()],
    )
    assert len(results) == 1, f"Expected 1 result from good provider, got {len(results)}"
    assert results[0].provider == "good"
    print("[PASS] Failing-provider resilience: broken provider skipped, good provider returned 1 result")


async def test_serialization() -> None:
    """Ensure NewsArticle round-trips through JSON via model_dump."""
    article = NewsArticle(
        title="Test", url="https://example.com", snippet="hello",
        source="src", provider="test", published_at="2026-01-01T00:00:00",
        query="q", language="en", country="us",
    )
    data = article.model_dump(mode="json")
    restored = NewsArticle.model_validate(data)
    assert restored == article
    print("[PASS] Serialization round-trip OK")
    print(f"       JSON: {json.dumps(data, indent=2)}")


async def main() -> None:
    print("=" * 80)
    print(" News Search — Manual Test Suite")
    print("=" * 80)

    # Unit-style checks (no network)
    await test_dedupe_logic()
    await test_failing_provider_resilience()
    await test_serialization()

    # Live provider checks (require network, some require API keys)
    await test_single_provider_duckduckgo()
    await test_single_provider_rss()
    await test_single_provider_gnews()
    await test_single_provider_newsapi()
    await test_orchestrated_search()

    print("\n" + "=" * 80)
    print(" All tests completed.")
    print("=" * 80)


if __name__ == "__main__":
    asyncio.run(main())
