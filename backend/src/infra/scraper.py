from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import structlog
from crawl4ai import (
    AsyncWebCrawler,
    BrowserConfig,
    CrawlerRunConfig,
    DefaultMarkdownGenerator,
    PruningContentFilter,
)

log = structlog.get_logger()


@dataclass
class LLMPage:
    url: str
    final_url: str
    markdown: str
    metadata: dict[str, Any]


class Crawl4AIScraper:
    """Infra adapter for scraping web pages into clean LLM-ready markdown."""

    def __init__(
        self,
        headless: bool = True,
        verbose: bool = False,
    ) -> None:
        self._browser_config = BrowserConfig(
            headless=headless,
            verbose=verbose,
        )
        self._crawler_config = CrawlerRunConfig(
            markdown_generator=DefaultMarkdownGenerator(
                content_filter=PruningContentFilter(),
            ),
        )

    async def scrape(self, url: str) -> LLMPage:
        async with AsyncWebCrawler(config=self._browser_config) as crawler:
            container = await crawler.arun(url=url, config=self._crawler_config)

        result = container._results[0]
        md = (result.markdown.raw_markdown or "").strip() if result.markdown else ""
        log.info(
            "page_scraped",
            url=url,
            status_code=result.status_code,
            markdown_len=len(md),
        )
        return LLMPage(
            url=url,
            final_url=result.redirected_url or result.url,
            markdown=md,
            metadata={
                "success": result.success,
                "status_code": result.status_code,
                "error_message": result.error_message,
                "links_count": len(result.links or []),
            },
        )
