from __future__ import annotations

import structlog

from src.domain.exceptions import ChunkingError
from src.domain.models import Document, DocumentChunk, DocumentStatus
from src.domain.protocols import ChunkRepository, DocumentRepository, EmbeddingService
from src.infra.docling import DoclingServiceClient

log = structlog.get_logger()


async def ingest_document(
    source: str,
    filename: str,
    content_type: str,
    doc_repo: DocumentRepository,
    chunk_repo: ChunkRepository,
    embedding_service: EmbeddingService,
    docling_client: DoclingServiceClient,
) -> Document:
    document = Document(filename=filename, source_url=source, content_type=content_type)
    await doc_repo.save(document)
    log.info("document_ingestion_started", document_id=document.id, filename=filename)

    try:
        await doc_repo.update_status(document.id, DocumentStatus.PROCESSING)

        if source.startswith("http://") or source.startswith("https://"):
            raw_chunks = await docling_client.chunk_url(source)
        else:
            raw_chunks = await docling_client.chunk_file(source)
        log.info("document_parsed", document_id=document.id, chunk_count=len(raw_chunks))

        texts = [rc.contextualized for rc in raw_chunks]
        embeddings = embedding_service.embed(texts)
        log.info("embeddings_generated", document_id=document.id, count=len(embeddings))

        domain_chunks: list[DocumentChunk] = []
        for idx, (rc, emb) in enumerate(zip(raw_chunks, embeddings)):
            domain_chunks.append(
                DocumentChunk(
                    document_id=document.id,
                    text=rc.text,
                    contextualized=rc.contextualized,
                    headings=rc.headings,
                    captions=rc.captions,
                    page_numbers=rc.page_numbers,
                    embedding=emb,
                    chunk_index=idx,
                )
            )

        saved_count = await chunk_repo.save_bulk(domain_chunks)

        page_numbers: set[int] = set()
        for rc in raw_chunks:
            page_numbers.update(rc.page_numbers)
        page_count = max(page_numbers) if page_numbers else 0

        await doc_repo.update_status(
            document.id,
            DocumentStatus.COMPLETED,
            page_count=page_count,
            chunk_count=saved_count,
        )
        log.info(
            "document_ingestion_completed",
            document_id=document.id,
            chunks=saved_count,
            pages=page_count,
        )

        document.status = DocumentStatus.COMPLETED
        document.page_count = page_count
        document.chunk_count = saved_count
        return document

    except Exception as exc:
        await doc_repo.update_status(document.id, DocumentStatus.FAILED)
        log.error("document_ingestion_failed", document_id=document.id, error=str(exc))
        raise ChunkingError(source=source, reason=str(exc)) from exc
