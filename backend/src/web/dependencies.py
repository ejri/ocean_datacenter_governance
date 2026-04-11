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
from src.infra.scraper import Crawl4AIScraper


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-4-20250514"
    allowed_origins: str = "http://localhost:3000,http://frontend:3000"

    elasticsearch_url: str = "http://localhost:9200"
    elasticsearch_index_prefix: str = "ocean"
    embedding_model: str = "google/embeddinggemma-300m"
    docling_service_url: str = "http://localhost:8001"

    # News providers
    gnews_api_key: str = ""
    newsapi_key: str = ""
    news_provider_timeout: int = 20
    news_duckduckgo_region: str = "us-en"
    news_duckduckgo_safesearch: str = "moderate"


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


def _get_news_providers(
    settings: Annotated[Settings, Depends(get_settings)],
) -> list:
    from src.infra.news import (
        DuckDuckGoNewsProvider,
        GNewsProvider,
        NewsAPIProvider,
        RSSNewsProvider,
    )

    providers: list = [
        DuckDuckGoNewsProvider(
            region=settings.news_duckduckgo_region,
            safesearch=settings.news_duckduckgo_safesearch,
            timeout=settings.news_provider_timeout,
        ),
        GNewsProvider(
            api_key=settings.gnews_api_key,
            timeout=settings.news_provider_timeout,
        ),
        NewsAPIProvider(
            api_key=settings.newsapi_key,
            timeout=settings.news_provider_timeout,
        ),
        RSSNewsProvider(timeout=settings.news_provider_timeout),
    ]
    return providers


SettingsDep = Annotated[Settings, Depends(get_settings)]
DocumentRepoDep = Annotated[ElasticDocumentRepository, Depends(_get_document_repo)]
ChunkRepoDep = Annotated[ElasticChunkRepository, Depends(_get_chunk_repo)]
EmbeddingServiceDep = Annotated[SentenceTransformerEmbeddings, Depends(_get_embedding_service)]
DoclingClientDep = Annotated[DoclingServiceClient, Depends(_get_docling_client)]
NewsProvidersDep = Annotated[list, Depends(_get_news_providers)]


def _get_scraper(request: Request) -> Crawl4AIScraper:
    return request.app.state.scraper


ScraperDep = Annotated[Crawl4AIScraper, Depends(_get_scraper)]
