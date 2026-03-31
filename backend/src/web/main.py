from __future__ import annotations

from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor, ConsoleSpanExporter

from src.infra.elasticsearch import close_es_client, create_es_client, ensure_indices
from src.infra.docling import DoclingServiceClient
from src.infra.embeddings import SentenceTransformerEmbeddings
from src.web.dependencies import get_settings
from src.web.middleware import add_request_id_middleware
from src.web.routers.chat import router as chat_router
from src.web.routers.documents import router as documents_router
from src.web.routers.health import router as health_router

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


def _configure_otel(app: FastAPI, service_name: str, endpoint: str) -> None:
    resource = Resource.create({"service.name": service_name})
    provider = TracerProvider(resource=resource)

    if endpoint:
        provider.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=endpoint)))
        log.info("otel_otlp_exporter_configured", endpoint=endpoint)
    else:
        provider.add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))
        log.info("otel_console_exporter_configured")

    trace.set_tracer_provider(provider)
    FastAPIInstrumentor.instrument_app(app)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()

    es_client = create_es_client(settings.elasticsearch_url)
    await ensure_indices(es_client)
    app.state.es_client = es_client
    log.info("elasticsearch_connected", url=settings.elasticsearch_url)

    embedding_service = SentenceTransformerEmbeddings(model_name=settings.embedding_model)
    app.state.embedding_service = embedding_service
    log.info("embedding_service_ready", model=settings.embedding_model)

    docling_client = DoclingServiceClient(base_url=settings.docling_service_url)
    app.state.docling_client = docling_client
    log.info("docling_client_configured", url=settings.docling_service_url)

    yield

    await close_es_client(es_client)
    log.info("shutdown_complete")


def create_app() -> FastAPI:
    _configure_structlog()
    settings = get_settings()

    app = FastAPI(
        title="Oceanic Data Center Governance API",
        version="0.3.0",
        lifespan=lifespan,
    )

    _configure_otel(app, settings.otel_service_name, settings.otel_exporter_endpoint)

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
    app.include_router(chat_router, prefix="/api")
    app.include_router(documents_router, prefix="/api")

    return app


app = create_app()
