from __future__ import annotations

from datetime import datetime
from enum import Enum
from uuid import uuid4

from pydantic import BaseModel, Field


# ──────────────────────────────────────────────
# Domain Enums
# ──────────────────────────────────────────────

class DocumentStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


# ──────────────────────────────────────────────
# Domain Models
# ──────────────────────────────────────────────

class Document(BaseModel):
    id: str = Field(default_factory=lambda: uuid4().hex)
    filename: str
    source_url: str | None = None
    content_type: str = ""
    status: DocumentStatus = DocumentStatus.PENDING
    page_count: int = 0
    chunk_count: int = 0
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
    metadata: dict = Field(default_factory=dict)


class DocumentChunk(BaseModel):
    id: str = Field(default_factory=lambda: uuid4().hex)
    document_id: str
    text: str
    contextualized: str
    headings: list[str] = Field(default_factory=list)
    captions: list[str] = Field(default_factory=list)
    page_numbers: list[int] = Field(default_factory=list)
    embedding: list[float] = Field(default_factory=list)
    chunk_index: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ChatMessage(BaseModel):
    role: str = Field(..., min_length=1, max_length=32)
    content: str = Field(..., min_length=1, max_length=5000)


# ──────────────────────────────────────────────
# Request / Response Schemas
# ──────────────────────────────────────────────

class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(..., min_length=1, max_length=12)


class DocumentSource(BaseModel):
    type: str = "document"
    document_id: str
    filename: str = ""
    headings: str = ""
    pages: str = ""
    chunk_text: str = ""


class WebSource(BaseModel):
    type: str = "web"
    title: str = ""
    url: str = ""
    source: str = ""
    snippet: str = ""
    published_at: str = ""


class ChatResponse(BaseModel):
    text: str
    sources: list[DocumentSource | WebSource] = Field(default_factory=list)


class DocumentUploadResponse(BaseModel):
    id: str
    filename: str
    status: DocumentStatus


class DocumentDetailResponse(BaseModel):
    id: str
    filename: str
    source_url: str | None = None
    content_type: str
    status: DocumentStatus
    page_count: int
    chunk_count: int
    uploaded_at: datetime
    metadata: dict = Field(default_factory=dict)


class DocumentListResponse(BaseModel):
    documents: list[DocumentDetailResponse]
    total: int


# ──────────────────────────────────────────────
# News Models
# ──────────────────────────────────────────────

class NewsArticle(BaseModel):
    title: str
    url: str
    snippet: str = ""
    source: str = ""
    provider: str = ""
    published_at: str | None = None
    query: str = ""
    language: str | None = None
    country: str | None = None


class NewsSearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    max_results_per_provider: int = Field(default=10, ge=1, le=50)
    dedupe: bool = True
    language: str = "en"
    country: str | None = None
    timelimit: str | None = None


class NewsSearchResponse(BaseModel):
    results: list[NewsArticle]
    total: int
