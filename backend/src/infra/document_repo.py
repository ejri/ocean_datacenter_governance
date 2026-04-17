from __future__ import annotations

import structlog
from elasticsearch import AsyncElasticsearch

from src.domain.models import Document, DocumentStatus
from src.infra.elasticsearch import DOCUMENTS_INDEX

log = structlog.get_logger()


class ElasticDocumentRepository:
    """Infra adapter implementing DocumentRepository protocol."""

    def __init__(self, client: AsyncElasticsearch) -> None:
        self._client = client

    async def save(self, document: Document) -> Document:
        body = document.model_dump(mode="json")
        await self._client.index(
            index=DOCUMENTS_INDEX,
            id=document.id,
            document=body,
        )
        log.info("document_saved", document_id=document.id, filename=document.filename)
        return document

    async def get_by_id(self, document_id: str) -> Document | None:
        try:
            resp = await self._client.get(index=DOCUMENTS_INDEX, id=document_id)
            return Document.model_validate(resp["_source"])
        except Exception:
            return None

    async def list_all(self, limit: int = 50, offset: int = 0) -> list[Document]:
        try:
            resp = await self._client.search(
                index=DOCUMENTS_INDEX,
                body={
                    "query": {"match_all": {}},
                    "sort": [{"uploaded_at": {"order": "desc"}}],
                    "from": offset,
                    "size": limit,
                },
            )
        except Exception as exc:  # noqa: BLE001
            log.warning("document_list_search_failed", error=str(exc))
            return []

        out: list[Document] = []
        for hit in resp.get("hits", {}).get("hits", []):
            try:
                out.append(Document.model_validate(hit["_source"]))
            except Exception as exc:  # noqa: BLE001
                log.warning("document_hit_invalid", hit_id=hit.get("_id"), error=str(exc))
        return out

    async def update_status(
        self, document_id: str, status: DocumentStatus, **fields: object
    ) -> None:
        doc_body: dict = {"status": status.value, **fields}
        await self._client.update(
            index=DOCUMENTS_INDEX,
            id=document_id,
            doc=doc_body,
        )
        log.info("document_status_updated", document_id=document_id, status=status.value)

    async def delete(self, document_id: str) -> bool:
        try:
            await self._client.delete(index=DOCUMENTS_INDEX, id=document_id)
            log.info("document_deleted", document_id=document_id)
            return True
        except Exception:
            log.warning("document_delete_failed", document_id=document_id)
            return False
