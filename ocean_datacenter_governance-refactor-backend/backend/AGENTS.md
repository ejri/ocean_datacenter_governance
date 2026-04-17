# Backend Agent Guide

## Project Overview

**ocean-dc-backend** (v0.3.0) — A RAG-powered regulatory assistant API for oceanic data center governance on North America's West Coast. Built with FastAPI, Elasticsearch, and Pydantic-AI (Anthropic Claude).

Requires **Python ≥ 3.14**.

---

## Repository Layout

```
backend/
├── pyproject.toml          # Dependencies and project metadata
├── .env                    # Local environment variables (not committed)
├── .env.example            # Template for required env vars
├── src/
│   ├── domain/             # Pure domain layer — no I/O, no frameworks
│   │   ├── models.py       # Pydantic domain models and request/response schemas
│   │   ├── protocols.py    # Structural (Protocol) interfaces for repos and services
│   │   └── exceptions.py   # Domain-specific exception hierarchy
│   ├── infra/              # Concrete infrastructure implementations
│   │   ├── elasticsearch.py    # ES client factory, index creation, mappings
│   │   ├── document_repo.py    # ElasticDocumentRepository (implements DocumentRepository)
│   │   ├── chunk_repo.py       # ElasticChunkRepository (implements ChunkRepository)
│   │   ├── embeddings.py       # SentenceTransformerEmbeddings (implements EmbeddingService)
│   │   ├── docling.py          # DoclingServiceClient — HTTP client to docling-service
│   │   ├── news.py             # News provider adapters (DuckDuckGo, GNews, NewsAPI, RSS)
│   │   └── scraper.py          # Crawl4AIScraper — web page scraper for LLM-ready markdown
│   ├── services/
│   │   ├── agents/
│   │   │   └── chat_agent.py   # Pydantic-AI Agent definition, system prompt, tools
│   │   └── logic/
│   │       ├── chat.py         # Chat orchestration logic (calls agent)
│   │       ├── documents.py    # Document ingestion pipeline (upload → chunk → embed → index)
│   │       └── news.py         # News orchestration (concurrent providers, dedupe, sort)
│   └── web/
│       ├── main.py             # FastAPI app factory and lifespan
│       ├── dependencies.py     # FastAPI Depends factories + Settings (pydantic-settings)
│       ├── middleware.py        # Request-ID middleware
│       └── routers/
│           ├── chat.py         # POST /api/chat
│           ├── documents.py    # POST /api/documents, GET /api/documents, etc.
│           ├── news.py         # POST /api/news/search
│           └── health.py       # GET /health
├── tests/
│   └── test_news_manual.py     # Manual test script for news providers
```

---

## Architecture

```
HTTP Request
    │
    ▼
web/routers/          ← thin HTTP layer, validation only
    │
    ▼
services/logic/       ← orchestration, business rules
    │
    ▼
services/agents/      ← AI agent (Pydantic-AI + Anthropic Claude)
    │
    ▼
infra/                ← Elasticsearch, embeddings, scraper, docling HTTP client, news providers
    │
    ▼
domain/               ← models (Pydantic), protocols (structural typing), exceptions
```

**Key design rules:**
- `domain/` has **zero** external dependencies — only stdlib + pydantic.
- `infra/` depends on `domain/` but never on `services/` or `web/`.
- `services/` depends on `domain/` protocols (not concrete infra classes) — depends on abstractions.
- `web/` wires everything together via FastAPI `Depends`.

---

## Domain Models (`src/domain/models.py`)

| Model | Purpose |
|---|---|
| `Document` | Metadata record for an uploaded document |
| `DocumentChunk` | A chunked text slice with embedding and context |
| `ChatMessage` | Single turn in a conversation (`role`, `content`) |
| `ChatRequest` | Request body: list of `ChatMessage` (1–12 items) |
| `DocumentSource` | Source reference from the Elasticsearch index (`document_id`, `headings`, `pages`, `chunk_text`) |
| `WebSource` | Source reference from a news provider or scraped page (`title`, `url`, `source`, `snippet`, `published_at`) |
| `ChatResponse` | Response body: `text: str`, `sources: list[DocumentSource \| WebSource]` |
| `NewsArticle` | Single news result (`title`, `url`, `snippet`, `source`, `provider`, `published_at`, `query`) |
| `NewsSearchRequest` | Request body for standalone news search |
| `NewsSearchResponse` | Response body: `results: list[NewsArticle]`, `total: int` |
| `DocumentUploadResponse` | Returned after upload: `id`, `filename`, `status` |
| `DocumentDetailResponse` | Full document detail including counts |
| `DocumentStatus` | Enum: `pending` → `processing` → `completed` / `failed` |

---

## Domain Protocols (`src/domain/protocols.py`)

Structural interfaces that all infra implementations must satisfy:

- **`DocumentRepository`** — `save`, `get_by_id`, `list_all`, `update_status`
- **`ChunkRepository`** — `save_bulk`, `search`, `get_by_document_id`, `delete_by_document_id`
- **`EmbeddingService`** — `embed(texts) -> list[list[float]]`, `embed_query(text) -> list[float]`
- **`NewsProvider`** — `name: str`, `search(query, max_results, **kwargs) -> list[NewsArticle]`

---

## Infrastructure (`src/infra/`)

### Elasticsearch (`elasticsearch.py`)
- Two indices: `ocean_documents`, `ocean_document_chunks`
- Chunks index uses `dense_vector` (768 dims, cosine similarity) for semantic search
- `create_es_client(url)` → `AsyncElasticsearch`
- `ensure_indices(client)` — idempotent index creation on startup
- `close_es_client(client)` — called in lifespan shutdown

### Embeddings (`embeddings.py`)
- Model: `google/embeddinggemma-300m` (768-dim vectors, gated — requires `HF_TOKEN`)
- Asymmetric encoding: `encode_document()` for document chunks, `encode_query()` for search queries
- Loaded once at startup, stored in `app.state.embedding_service`

### Chunk Repository (`chunk_repo.py`)
- Hybrid BM25 + kNN search with manual Reciprocal Rank Fusion (RRF, k=60)
- BM25 and kNN legs run concurrently via `asyncio.gather`
- BM25 requires `minimum_should_match: 1` to filter tangential hits
- Fetches `top_k * 4` candidates per leg, merges, returns top `top_k`

### Docling Client (`docling.py`)
- HTTP client to the companion `docling-service` (default: `http://localhost:8001`)
- Handles PDF-to-structured-text conversion and chunking
- Stored in `app.state.docling_client`

### Web Scraper (`scraper.py`)
- Uses `crawl4ai` (v0.8.6) with headless Chromium via Playwright
- `PruningContentFilter` removes boilerplate (nav, footers, ads) for clean LLM input
- Returns `LLMPage` dataclass with URL, final URL, markdown content, and metadata
- Initialized once at startup, stored in `app.state.scraper`

### News Providers (`news.py`)
Four adapters implementing the `NewsProvider` protocol:

| Class | Package | API key required | Region |
|---|---|---|---|
| `DuckDuckGoNewsProvider` | `ddgs` ≥ 9.0 | No | `us-en` (default) |
| `GNewsProvider` | `httpx` | Yes — `GNEWS_API_KEY` | — |
| `NewsAPIProvider` | `httpx` | Yes — `NEWSAPI_KEY` | — |
| `RSSNewsProvider` | `httpx` + stdlib | No | — |

Providers with missing API keys return `[]` silently. All providers return `list[NewsArticle]`.

**RSS feeds** are topic-focused: NOAA Fisheries, EPA News, Data Center Dynamics, AP Science, Reuters Environment. Matching requires 2+ token hits (short words ≤3 chars excluded) to reduce false positives.

**Note:** ddgs v9 uses `query=` parameter (not `keywords=`) in `.news()`.

---

## Chat Agent (`src/services/agents/chat_agent.py`)

- Built with **Pydantic-AI** using `anthropic:claude-sonnet-4-20250514`
- `ChatDeps` dataclass:
  ```python
  @dataclass
  class ChatDeps:
      chunk_repo: ChunkRepository
      embedding_service: EmbeddingService
      news_providers: list[NewsProvider]
      scraper: Crawl4AIScraper
      sources: list[DocumentSource | WebSource] = field(default_factory=list)
  ```
- System prompt defines a 5-step workflow: search documents first, optionally search news, optionally scrape a relevant page, cite sources, or state no info found. No static regulatory data hardcoded.
- **`search_documents` tool** — embeds query via `embed_query()`, performs hybrid semantic + keyword search in Elasticsearch; appends `DocumentSource` entries to `deps.sources`; returns `[{"info": "No matching documents..."}]` sentinel if empty
- **`search_news_online` tool** — calls `search_news()` orchestrator with `deps.news_providers`; appends `WebSource` entries to `deps.sources`; returns `[{"info": "No relevant news..."}]` sentinel if empty
- **`scrape_webpage` tool** — scrapes a URL for full page content as clean markdown; URL must exist in previously collected `WebSource` entries (validation enforced); updates the existing `WebSource` in-place with richer snippet (no duplicate source created); content capped at 8000 chars

---

## News Orchestration (`src/services/logic/news.py`)

```python
async def search_news(
    query: str,
    providers: list[NewsProvider],
    max_results_per_provider: int = 10,
    dedupe: bool = True,
    concurrency: int = 5,
    **kwargs,
) -> list[NewsArticle]:
```

- Runs all providers concurrently (bounded by `concurrency`)
- Deduplicates by normalized URL
- Sorts by provider priority: gnews=4, newsapi=3, duckduckgo=2, rss=1
- Individual provider failures are caught and logged as warnings (not raised)

---

## Web Layer (`src/web/`)

### Settings (`dependencies.py` — `Settings` class)

| Variable | Default | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | `""` | Required for chat |
| `ANTHROPIC_MODEL` | `claude-sonnet-4-20250514` | LLM model |
| `ELASTICSEARCH_URL` | `http://localhost:9200` | ES endpoint |
| `ELASTICSEARCH_INDEX_PREFIX` | `ocean` | Index prefix |
| `EMBEDDING_MODEL` | `google/embeddinggemma-300m` | Embeddings model (gated, needs `HF_TOKEN`) |
| `DOCLING_SERVICE_URL` | `http://localhost:8001` | Docling sidecar |
| `ALLOWED_ORIGINS` | `http://localhost:3000,...` | CORS origins |
| `HF_TOKEN` | — | Hugging Face token for gated models (required) |
| `GNEWS_API_KEY` | `""` | GNews provider (optional) |
| `NEWSAPI_KEY` | `""` | NewsAPI provider (optional) |
| `NEWS_PROVIDER_TIMEOUT` | `20` | HTTP timeout for news providers (seconds) |
| `NEWS_DUCKDUCKGO_REGION` | `us-en` | DuckDuckGo region (US/Canada focused) |
| `NEWS_DUCKDUCKGO_SAFESEARCH` | `moderate` | DuckDuckGo safe search level |

### Dependency Injection Pattern
Services are instantiated at startup in `lifespan()` and stored on `app.state`. FastAPI `Depends` helpers in `dependencies.py` extract them from the request:

```
app.state.es_client          → DocumentRepoDep / ChunkRepoDep
app.state.embedding_service  → EmbeddingServiceDep
app.state.docling_client     → DoclingClientDep
app.state.scraper            → ScraperDep
NewsProvidersDep             → list[NewsProvider] (built per-request from Settings)
```

### API Endpoints

| Method | Path | Router file | Description |
|---|---|---|---|
| `GET` | `/health` | `routers/health.py` | Health check |
| `POST` | `/api/chat` | `routers/chat.py` | Chat with agent; returns `ChatResponse{text, sources}` |
| `POST` | `/api/news/search` | `routers/news.py` | Standalone news search |
| `POST` | `/api/documents` | `routers/documents.py` | Upload document |
| `GET` | `/api/documents` | `routers/documents.py` | List documents |
| `GET` | `/api/documents/{id}` | `routers/documents.py` | Get document detail |
| `DELETE` | `/api/documents/{id}` | `routers/documents.py` | Delete document |

---

## Running Locally

```bash
cd backend
uv sync                        # install dependencies (preferred)
cp .env.example .env           # fill in ANTHROPIC_API_KEY and HF_TOKEN at minimum
uv run uvicorn src.web.main:app --reload --port 8000
```

Requires a running Elasticsearch instance (default `localhost:9200`) and the `docling-service` sidecar (`localhost:8001`). Use `docker-compose.yml` at the repo root to start all services together.

To run the manual news test script:
```bash
uv run python -m tests.test_news_manual
```

---

## Adding New Features

- **New domain model** → `src/domain/models.py`
- **New infra implementation** (new DB, new embedder, new news provider) → `src/infra/`, implement the matching protocol in `domain/protocols.py`
- **New business logic** → `src/services/logic/`
- **New API endpoint** → create/extend a router in `src/web/routers/`, register it in `main.py`
- **New agent tool** → add `@chat_agent.tool` decorated function in `src/services/agents/chat_agent.py`
- **New setting** → add field to `Settings` in `src/web/dependencies.py` and document it in `.env.example`
- **New news provider** → implement `NewsProvider` protocol in `src/infra/news.py`, add to `_get_news_providers()` in `dependencies.py`
