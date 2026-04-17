from __future__ import annotations

import asyncio

import structlog
from elasticsearch import AsyncElasticsearch
from elasticsearch.helpers import async_bulk

from src.domain.models import DocumentChunk
from src.infra.elasticsearch import CHUNKS_INDEX

log = structlog.get_logger()


class ElasticChunkRepository:
    """Infra adapter implementing ChunkRepository protocol with hybrid BM25 + kNN search."""

    def __init__(self, client: AsyncElasticsearch) -> None:
        self._client = client

    async def save_bulk(self, chunks: list[DocumentChunk]) -> int:
        actions = [
            {
                "_index": CHUNKS_INDEX,
                "_id": chunk.id,
                "_source": chunk.model_dump(mode="json"),
            }
            for chunk in chunks
        ]
        success, errors = await async_bulk(self._client, actions)
        if errors:
            log.warning("chunk_bulk_errors", error_count=len(errors))
        log.info("chunks_saved", count=success)
        return success

    async def search(
        self, query: str, embedding: list[float], top_k: int = 5
    ) -> list[DocumentChunk]:
        fetch_k = top_k * 4

        bm25_resp, knn_resp = await asyncio.gather(
            self._client.search(
                index=CHUNKS_INDEX,
                body={
                    "size": fetch_k,
                    "query": {
                        "bool": {
                            "should": [
                                {"match": {"contextualized": {"query": query, "boost": 1.0}}},
                                {"match": {"text": {"query": query, "boost": 0.5}}},
                            ],
                            "minimum_should_match": 1,
                        }
                    },
                    "_source": True,
                },
            ),
            self._client.search(
                index=CHUNKS_INDEX,
                body={
                    "size": fetch_k,
                    "knn": {
                        "field": "embedding",
                        "query_vector": embedding,
                        "k": fetch_k,
                        "num_candidates": fetch_k * 5,
                    },
                    "_source": True,
                },
            ),
        )

        RRF_K = 60
        scores: dict[str, float] = {}
        sources: dict[str, dict] = {}

        for rank, hit in enumerate(bm25_resp["hits"]["hits"], start=1):
            doc_id = hit["_id"]
            scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (RRF_K + rank)
            sources[doc_id] = hit["_source"]

        for rank, hit in enumerate(knn_resp["hits"]["hits"], start=1):
            doc_id = hit["_id"]
            scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (RRF_K + rank)
            sources[doc_id] = hit["_source"]

        top_ids = sorted(scores, key=lambda d: scores[d], reverse=True)[:top_k]
        results = [DocumentChunk.model_validate(sources[doc_id]) for doc_id in top_ids]
        log.info("chunk_search_completed", query_len=len(query), results=len(results))
        return results

    async def get_by_document_id(self, document_id: str) -> list[DocumentChunk]:
        resp = await self._client.search(
            index=CHUNKS_INDEX,
            body={
                "query": {"term": {"document_id": document_id}},
                "sort": [{"chunk_index": {"order": "asc"}}],
                "size": 10000,
            },
        )
        return [
            DocumentChunk.model_validate(hit["_source"])
            for hit in resp["hits"]["hits"]
        ]

    async def delete_by_document_id(self, document_id: str) -> int:
        resp = await self._client.delete_by_query(
            index=CHUNKS_INDEX,
            body={"query": {"term": {"document_id": document_id}}},
        )
        deleted = resp.get("deleted", 0)
        log.info("chunks_deleted", document_id=document_id, count=deleted)
        return deleted
