from __future__ import annotations

from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.infra.elasticsearch import close_es_client, create_es_client, ensure_indices
from src.infra.docling import DoclingServiceClient
from src.infra.scraper import Crawl4AIScraper
from src.web.dependencies import get_settings
from src.web.middleware import add_request_id_middleware
from src.web.routers.documents import router as documents_router
from src.web.routers.forms import router as forms_router
from src.web.routers.health import router as health_router
from src.web.routers.news import router as news_router
from src.web.routers.geodata import router as geodata_router

log = structlog.get_logger()


def _configure_structlog() -> None:
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.JSONRenderer(),
        ]
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()

    es_client = create_es_client(settings.elasticsearch_url)
    app.state.es_client = es_client
    try:
        await ensure_indices(es_client)
        log.info("elasticsearch_connected", url=settings.elasticsearch_url)
    except Exception as exc:  # noqa: BLE001
        # Allow API to start even when ES is down (forms/geodata still work).
        log.warning("elasticsearch_unavailable", url=settings.elasticsearch_url, error=str(exc))

    # Embeddings can be heavy / gated; don't block startup.
    app.state.embedding_service = None
    if settings.enable_embeddings:
        try:
            from src.infra.embeddings import SentenceTransformerEmbeddings

            embedding_service = SentenceTransformerEmbeddings(model_name=settings.embedding_model)
            app.state.embedding_service = embedding_service
            log.info("embedding_service_ready", model=settings.embedding_model)
        except Exception as exc:  # noqa: BLE001
            log.warning("embedding_service_unavailable", model=settings.embedding_model, error=str(exc))

    docling_client = DoclingServiceClient(base_url=settings.docling_service_url)
    app.state.docling_client = docling_client
    log.info("docling_client_configured", url=settings.docling_service_url)

    app.state.scraper = Crawl4AIScraper()
    log.info("scraper_ready")

    yield

    try:
        await close_es_client(es_client)
    except Exception as exc:  # noqa: BLE001
        log.warning("es_client_close_failed", error=str(exc))
    log.info("shutdown_complete")


def create_app() -> FastAPI:
    _configure_structlog()
    settings = get_settings()

    app = FastAPI(
        title="Oceanic Data Center Governance API",
        version="0.3.0",
        lifespan=lifespan,
    )

    app.middleware("http")(add_request_id_middleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            origin.strip()
            for origin in settings.allowed_origins.split(",")
            if origin.strip()
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router)
    app.include_router(documents_router, prefix="/api")
    app.include_router(forms_router, prefix="/api")
    app.include_router(news_router, prefix="/api")
    app.include_router(geodata_router, prefix="/api")

    # Chat requires Anthropic credentials; don't prevent the rest of the API from starting.
    if settings.anthropic_api_key.strip():
        from src.web.routers.chat import router as chat_router

        app.include_router(chat_router, prefix="/api")
        log.info("chat_enabled")
    else:
        log.warning("chat_disabled_missing_anthropic_key")

    return app


app = create_app()
