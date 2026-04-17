from __future__ import annotations

import tempfile
from pathlib import Path

import structlog
from fastapi import APIRouter, HTTPException, UploadFile
from pydantic import BaseModel

from src.domain.exceptions import ChunkingError, DocumentNotFoundError
from src.domain.models import (
    DocumentDetailResponse,
    DocumentListResponse,
    DocumentUploadResponse,
)
from src.services.logic.documents import ingest_document
from src.web.dependencies import ChunkRepoDep, DoclingClientDep, DocumentRepoDep, EmbeddingServiceDep

log = structlog.get_logger()
router = APIRouter(prefix="/documents", tags=["documents"])


class UrlUploadRequest(BaseModel):
    url: str


@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile,
    doc_repo: DocumentRepoDep,
    chunk_repo: ChunkRepoDep,
    embedding_service: EmbeddingServiceDep,
    docling_client: DoclingClientDep,
) -> DocumentUploadResponse:
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename is required")

    with tempfile.NamedTemporaryFile(
        delete=False, suffix=Path(file.filename).suffix
    ) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        document = await ingest_document(
            source=tmp_path,
            filename=file.filename,
            content_type=file.content_type or "",
            doc_repo=doc_repo,
            chunk_repo=chunk_repo,
            embedding_service=embedding_service,
            docling_client=docling_client,
        )
    except ChunkingError as exc:
        log.warning("upload_chunking_failed", error=str(exc))
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    finally:
        Path(tmp_path).unlink(missing_ok=True)

    return DocumentUploadResponse(
        id=document.id,
        filename=document.filename,
        status=document.status,
    )


@router.post("/ingest-url", response_model=DocumentUploadResponse)
async def ingest_url(
    body: UrlUploadRequest,
    doc_repo: DocumentRepoDep,
    chunk_repo: ChunkRepoDep,
    embedding_service: EmbeddingServiceDep,
    docling_client: DoclingClientDep,
) -> DocumentUploadResponse:
    try:
        document = await ingest_document(
            source=body.url,
            filename=body.url.rsplit("/", 1)[-1] or "remote-document",
            content_type="application/octet-stream",
            doc_repo=doc_repo,
            chunk_repo=chunk_repo,
            embedding_service=embedding_service,
            docling_client=docling_client,
        )
    except ChunkingError as exc:
        log.warning("ingest_url_failed", url=body.url, error=str(exc))
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return DocumentUploadResponse(
        id=document.id,
        filename=document.filename,
        status=document.status,
    )


@router.get("/", response_model=DocumentListResponse)
async def list_documents(
    doc_repo: DocumentRepoDep,
    limit: int = 50,
    offset: int = 0,
) -> DocumentListResponse:
    try:
        documents = await doc_repo.list_all(limit=limit, offset=offset)
        items: list[DocumentDetailResponse] = []
        for doc in documents:
            try:
                items.append(DocumentDetailResponse.model_validate(doc.model_dump()))
            except Exception as exc:  # noqa: BLE001
                log.warning("list_documents_skip_row", document_id=getattr(doc, "id", None), error=str(exc))
        return DocumentListResponse(documents=items, total=len(items))
    except Exception as exc:  # noqa: BLE001
        log.exception("list_documents_failed", limit=limit, offset=offset, error=str(exc))
        return DocumentListResponse(documents=[], total=0)


@router.get("/{document_id}", response_model=DocumentDetailResponse)
async def get_document(
    document_id: str,
    doc_repo: DocumentRepoDep,
) -> DocumentDetailResponse:
    document = await doc_repo.get_by_id(document_id)
    if not document:
        raise HTTPException(status_code=404, detail=f"Document {document_id} not found")
    return DocumentDetailResponse.model_validate(document.model_dump())


@router.delete("/{document_id}")
async def delete_document(
    document_id: str,
    doc_repo: DocumentRepoDep,
    chunk_repo: ChunkRepoDep,
) -> dict[str, str]:
    document = await doc_repo.get_by_id(document_id)
    if not document:
        raise HTTPException(status_code=404, detail=f"Document {document_id} not found")

    await chunk_repo.delete_by_document_id(document_id)
    await doc_repo.delete(document_id)
    return {"status": "deleted", "document_id": document_id}
