from __future__ import annotations

import asyncio
from email.utils import parsedate_to_datetime
from typing import Any
from xml.etree import ElementTree as ET

import httpx
import structlog

from src.domain.models import NewsArticle
from src.domain.protocols import NewsProvider

try:
    from ddgs import DDGS
except ImportError:
    try:
        from duckduckgo_search import DDGS
    except ImportError:
        DDGS = None

log = structlog.get_logger()


class DuckDuckGoNewsProvider(NewsProvider):
    name = "duckduckgo"

    def __init__(
        self,
        region: str = "wt-wt",
        safesearch: str = "moderate",
        timeout: int = 20,
    ) -> None:
        self.region = region
        self.safesearch = safesearch
        self.timeout = timeout

    def _sync_search(
        self,
        query: str,
        max_results: int,
        timelimit: str | None = None,
    ) -> list[NewsArticle]:
        if DDGS is None:
            raise ImportError("Install duckduckgo-search: pip install duckduckgo-search")

        with DDGS(timeout=self.timeout) as ddgs:
            rows = ddgs.news(
                query=query,
                region=self.region,
                safesearch=self.safesearch,
                timelimit=timelimit,
                max_results=max_results,
            )

        return [
            NewsArticle(
                title=row.get("title", ""),
                url=row.get("url", ""),
                snippet=row.get("body", ""),
                source=row.get("source", ""),
                provider=self.name,
                published_at=row.get("date"),
                query=query,
            )
            for row in (rows or [])
        ]

    async def search(
        self,
        query: str,
        max_results: int = 10,
        **kwargs: Any,
    ) -> list[NewsArticle]:
        timelimit = kwargs.get("timelimit")
        return await asyncio.to_thread(
            self._sync_search, query, max_results, timelimit
        )


class GNewsProvider(NewsProvider):
    name = "gnews"

    def __init__(
        self,
        api_key: str = "",
        base_url: str = "https://gnews.io/api/v4",
        timeout: int = 20,
    ) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    async def search(
        self,
        query: str,
        max_results: int = 10,
        **kwargs: Any,
    ) -> list[NewsArticle]:
        if not self.api_key:
            return []

        params: dict[str, Any] = {
            "q": query,
            "lang": kwargs.get("language", "en"),
            "max": max_results,
            "apikey": self.api_key,
        }
        country = kwargs.get("country")
        if country:
            params["country"] = country

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            r = await client.get(f"{self.base_url}/search", params=params)
            r.raise_for_status()
            data = r.json()

        return [
            NewsArticle(
                title=row.get("title", ""),
                url=row.get("url", ""),
                snippet=row.get("description", "") or row.get("content", ""),
                source=(row.get("source") or {}).get("name", ""),
                provider=self.name,
                published_at=row.get("publishedAt"),
                query=query,
                language=kwargs.get("language", "en"),
                country=country,
            )
            for row in data.get("articles", [])
        ]


class NewsAPIProvider(NewsProvider):
    name = "newsapi"

    def __init__(
        self,
        api_key: str = "",
        base_url: str = "https://newsapi.org/v2",
        timeout: int = 20,
    ) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    async def search(
        self,
        query: str,
        max_results: int = 10,
        **kwargs: Any,
    ) -> list[NewsArticle]:
        if not self.api_key:
            return []

        params: dict[str, Any] = {
            "q": query,
            "language": kwargs.get("language", "en"),
            "pageSize": max_results,
            "page": kwargs.get("page", 1),
            "sortBy": kwargs.get("sort_by", "publishedAt"),
        }

        from_date = kwargs.get("from_date")
        to_date = kwargs.get("to_date")
        domains = kwargs.get("domains")
        if from_date:
            params["from"] = from_date
        if to_date:
            params["to"] = to_date
        if domains:
            params["domains"] = ",".join(domains) if isinstance(domains, list) else domains

        headers = {"X-Api-Key": self.api_key}

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            r = await client.get(
                f"{self.base_url}/everything", params=params, headers=headers
            )
            r.raise_for_status()
            data = r.json()

        return [
            NewsArticle(
                title=row.get("title", ""),
                url=row.get("url", ""),
                snippet=row.get("description", "") or row.get("content", ""),
                source=(row.get("source") or {}).get("name", ""),
                provider=self.name,
                published_at=row.get("publishedAt"),
                query=query,
                language=kwargs.get("language", "en"),
            )
            for row in data.get("articles", [])
        ]


class RSSNewsProvider(NewsProvider):
    name = "rss"

    _DEFAULT_FEEDS: dict[str, str] = {
        # ── Survivors (confirmed 200) ─────────────────────────────────────
        "Data Center Dynamics": "https://www.datacenterdynamics.com/en/rss/",
        "The Register DC": "https://www.theregister.com/data_centre/headlines.atom",
        "TechCrunch Infrastructure": "https://techcrunch.com/tag/data-centers/feed/",
        "Tom's Hardware Servers": "https://www.tomshardware.com/feeds/all",
        "Subsea World News": "https://subseaworldnews.com/feed/",
        "Offshore Energy": "https://www.offshore-energy.biz/feed/",
        "Light Reading": "https://www.lightreading.com/rss.xml",
        # ── Replacements ─────────────────────────────────────────────────
        "Data Center Post": "https://datacenterpost.com/feed",
        "Uptime Institute Journal": "https://journal.uptimeinstitute.com/feed",
    }

    def __init__(
        self,
        feeds: dict[str, str] | None = None,
        timeout: int = 20,
    ) -> None:
        self.timeout = timeout
        self.feeds = feeds or dict(self._DEFAULT_FEEDS)

    async def _fetch_feed(
        self, client: httpx.AsyncClient, source_name: str, url: str
    ) -> list[dict[str, str]]:
        try:
            r = await client.get(url, follow_redirects=True)
            r.raise_for_status()
            root = ET.fromstring(r.text)  # noqa: S314 — trusted RSS feed sources only
            items: list[dict[str, str]] = []

            # RSS 2.0 items
            for item in root.findall(".//item"):
                items.append(
                    {
                        "title": item.findtext("title", default=""),
                        "url": item.findtext("link", default=""),
                        "description": item.findtext("description", default=""),
                        "published_at": item.findtext("pubDate", default=""),
                        "source": source_name,
                    }
                )

            # Atom entries (e.g. .atom feeds)
            if not items:
                ns = {"atom": "http://www.w3.org/2005/Atom"}
                for entry in root.findall(".//atom:entry", ns):
                    link_el = entry.find("atom:link[@rel='alternate']", ns)
                    if link_el is None:
                        link_el = entry.find("atom:link", ns)
                    href = link_el.get("href", "") if link_el is not None else ""
                    summary = entry.findtext("atom:summary", default="", namespaces=ns)
                    if not summary:
                        summary = entry.findtext("atom:content", default="", namespaces=ns)
                    items.append(
                        {
                            "title": entry.findtext("atom:title", default="", namespaces=ns),
                            "url": href,
                            "description": summary,
                            "published_at": entry.findtext("atom:updated", default="", namespaces=ns),
                            "source": source_name,
                        }
                    )

            return items
        except Exception:
            log.warning("rss_feed_fetch_failed", source=source_name, url=url)
            return []

    async def search(
        self,
        query: str,
        max_results: int = 10,
        **kwargs: Any,
    ) -> list[NewsArticle]:
        query_lower = query.lower()
        query_tokens = [
            t for t in query_lower.split()
            if len(t) > 3  # skip short words like "the", "and", "on"
        ]
        min_token_hits = max(2, len(query_tokens) // 3)

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            tasks = [
                self._fetch_feed(client, source_name, feed_url)
                for source_name, feed_url in self.feeds.items()
            ]
            all_items_nested = await asyncio.gather(*tasks)

        matches: list[NewsArticle] = []
        for feed_items in all_items_nested:
            for row in feed_items:
                hay = f"{row['title']} {row['description']}".lower()
                token_hits = sum(1 for t in query_tokens if t in hay)
                if query_lower in hay or token_hits >= min_token_hits:
                    published = row.get("published_at")
                    try:
                        published = (
                            parsedate_to_datetime(published).isoformat()
                            if published
                            else None
                        )
                    except Exception:
                        pass

                    matches.append(
                        NewsArticle(
                            title=row["title"],
                            url=row["url"],
                            snippet=row["description"],
                            source=row["source"],
                            provider=self.name,
                            published_at=published,
                            query=query,
                        )
                    )

        matches.sort(key=lambda x: x.published_at or "", reverse=True)
        return matches[:max_results]
