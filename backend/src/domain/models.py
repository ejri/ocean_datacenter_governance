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


class ChatResponse(BaseModel):
    text: str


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
