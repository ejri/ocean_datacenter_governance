from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path

import httpx
import structlog

log = structlog.get_logger()


@dataclass
class RawDocumentChunk:
    """Chunk returned by the docling microservice."""

    text: str
    contextualized: str
    headings: list[str] = field(default_factory=list)
    captions: list[str] = field(default_factory=list)
    page_numbers: list[int] = field(default_factory=list)
    doc_item_refs: list[str] = field(default_factory=list)


class DoclingServiceClient:
    """Async HTTP client for the docling chunking microservice."""

    def __init__(self, base_url: str, timeout: float = 120.0) -> None:
        self._base_url = base_url.rstrip("/")
        self._timeout = timeout

    async def chunk_file(self, path: str | Path) -> list[RawDocumentChunk]:
        """Upload a local file to the docling service and return chunks."""
        file_path = Path(path)
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            with file_path.open("rb") as fh:
                response = await client.post(
                    f"{self._base_url}/chunk/file",
                    files={"file": (file_path.name, fh, "application/octet-stream")},
                )
        response.raise_for_status()
        return _parse_chunks(response.json())

    async def chunk_url(self, url: str) -> list[RawDocumentChunk]:
        """Ask the docling service to fetch and chunk a remote URL."""
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            response = await client.post(
                f"{self._base_url}/chunk/url",
                json={"url": url},
            )
        response.raise_for_status()
        return _parse_chunks(response.json())

    async def ping(self) -> bool:
        """Return True if the docling service is reachable."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(f"{self._base_url}/health")
            return resp.status_code == 200
        except Exception:
            return False


def _parse_chunks(payload: dict) -> list[RawDocumentChunk]:
    return [
        RawDocumentChunk(
            text=item["text"],
            contextualized=item["contextualized"],
            headings=item.get("headings", []),
            captions=item.get("captions", []),
            page_numbers=item.get("page_numbers", []),
            doc_item_refs=item.get("doc_item_refs", []),
        )
        for item in payload.get("chunks", [])
    ]
