from __future__ import annotations

from functools import lru_cache
from typing import Annotated

from elasticsearch import AsyncElasticsearch
from fastapi import Depends, Request
from pydantic_settings import BaseSettings, SettingsConfigDict

from src.infra.chunk_repo import ElasticChunkRepository
from src.infra.docling import DoclingServiceClient
from src.infra.document_repo import ElasticDocumentRepository
from src.infra.embeddings import SentenceTransformerEmbeddings


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-4-20250514"
    allowed_origins: str = "http://localhost:3000,http://frontend:3000"

    elasticsearch_url: str = "http://localhost:9200"
    elasticsearch_index_prefix: str = "ocean"
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    docling_service_url: str = "http://localhost:8001"

    otel_exporter_endpoint: str = ""
    otel_service_name: str = "ocean-dc-backend"


@lru_cache
def get_settings() -> Settings:
    return Settings()


def _get_es_client(request: Request) -> AsyncElasticsearch:
    return request.app.state.es_client


def _get_embedding_service(request: Request) -> SentenceTransformerEmbeddings:
    return request.app.state.embedding_service


def _get_docling_client(request: Request) -> DoclingServiceClient:
    return request.app.state.docling_client


def _get_document_repo(
    client: Annotated[AsyncElasticsearch, Depends(_get_es_client)],
) -> ElasticDocumentRepository:
    return ElasticDocumentRepository(client)


def _get_chunk_repo(
    client: Annotated[AsyncElasticsearch, Depends(_get_es_client)],
) -> ElasticChunkRepository:
    return ElasticChunkRepository(client)


SettingsDep = Annotated[Settings, Depends(get_settings)]
DocumentRepoDep = Annotated[ElasticDocumentRepository, Depends(_get_document_repo)]
ChunkRepoDep = Annotated[ElasticChunkRepository, Depends(_get_chunk_repo)]
EmbeddingServiceDep = Annotated[SentenceTransformerEmbeddings, Depends(_get_embedding_service)]
DoclingClientDep = Annotated[DoclingServiceClient, Depends(_get_docling_client)]
