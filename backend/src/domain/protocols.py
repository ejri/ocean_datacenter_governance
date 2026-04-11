from __future__ import annotations

from typing import Protocol, runtime_checkable

from src.domain.models import Document, DocumentChunk, DocumentStatus, NewsArticle


@runtime_checkable
class DocumentRepository(Protocol):
    async def save(self, document: Document) -> Document: ...
    async def get_by_id(self, document_id: str) -> Document | None: ...
    async def list_all(self, limit: int = 50, offset: int = 0) -> list[Document]: ...
    async def update_status(self, document_id: str, status: DocumentStatus, **fields: object) -> None: ...
    async def delete(self, document_id: str) -> bool: ...


@runtime_checkable
class ChunkRepository(Protocol):
    async def save_bulk(self, chunks: list[DocumentChunk]) -> int: ...
    async def search(self, query: str, embedding: list[float], top_k: int = 5) -> list[DocumentChunk]: ...
    async def get_by_document_id(self, document_id: str) -> list[DocumentChunk]: ...
    async def delete_by_document_id(self, document_id: str) -> int: ...


@runtime_checkable
class EmbeddingService(Protocol):
    def embed(self, texts: list[str]) -> list[list[float]]: ...
    def embed_query(self, text: str) -> list[float]: ...


@runtime_checkable
class NewsProvider(Protocol):
    name: str

    async def search(
        self,
        query: str,
        max_results: int = 10,
        **kwargs: object,
    ) -> list[NewsArticle]: ...
