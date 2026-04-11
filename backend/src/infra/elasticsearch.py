from __future__ import annotations

import structlog
from elasticsearch import AsyncElasticsearch

log = structlog.get_logger()

DOCUMENTS_INDEX = "ocean_documents"
CHUNKS_INDEX = "ocean_document_chunks"

DOCUMENTS_MAPPING = {
    "mappings": {
        "properties": {
            "id": {"type": "keyword"},
            "filename": {"type": "keyword"},
            "source_url": {"type": "keyword"},
            "content_type": {"type": "keyword"},
            "status": {"type": "keyword"},
            "page_count": {"type": "integer"},
            "chunk_count": {"type": "integer"},
            "uploaded_at": {"type": "date"},
            "metadata": {"type": "object", "enabled": False},
        }
    }
}

CHUNKS_MAPPING = {
    "mappings": {
        "properties": {
            "id": {"type": "keyword"},
            "document_id": {"type": "keyword"},
            "text": {"type": "text", "analyzer": "standard"},
            "contextualized": {"type": "text", "analyzer": "standard"},
            "headings": {"type": "keyword"},
            "captions": {"type": "keyword"},
            "page_numbers": {"type": "integer"},
            "embedding": {
                "type": "dense_vector",
                "dims": 768,
                "index": True,
                "similarity": "cosine",
            },
            "chunk_index": {"type": "integer"},
            "created_at": {"type": "date"},
        }
    }
}


def create_es_client(elasticsearch_url: str) -> AsyncElasticsearch:
    return AsyncElasticsearch(hosts=[elasticsearch_url])


async def ensure_indices(client: AsyncElasticsearch) -> None:
    for index_name, mapping in [
        (DOCUMENTS_INDEX, DOCUMENTS_MAPPING),
        (CHUNKS_INDEX, CHUNKS_MAPPING),
    ]:
        if not await client.indices.exists(index=index_name):
            await client.indices.create(index=index_name, body=mapping)
            log.info("index_created", index=index_name)
        else:
            log.info("index_exists", index=index_name)


async def close_es_client(client: AsyncElasticsearch) -> None:
    await client.close()
    log.info("es_client_closed")
