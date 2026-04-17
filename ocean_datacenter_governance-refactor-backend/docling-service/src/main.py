from __future__ import annotations

import tempfile
from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile
from pydantic import BaseModel

from src.chunker import ChunkerStrategy, DoclingSemanticChunker

app = FastAPI(title="Docling Chunking Service", version="0.1.0")

_chunker = DoclingSemanticChunker(strategy=ChunkerStrategy.HYBRID)


# ── Schemas ──────────────────────────────────────────────────────────────────

class ChunkItem(BaseModel):
    text: str
    contextualized: str
    headings: list[str]
    captions: list[str]
    page_numbers: list[int]
    doc_item_refs: list[str]


class ChunkResponse(BaseModel):
    chunks: list[ChunkItem]
    total: int


class UrlRequest(BaseModel):
    url: str
    strategy: ChunkerStrategy = ChunkerStrategy.HYBRID


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/chunk/file", response_model=ChunkResponse)
async def chunk_file(file: UploadFile) -> ChunkResponse:
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename is required")

    with tempfile.NamedTemporaryFile(
        delete=False, suffix=Path(file.filename).suffix
    ) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        raw_chunks = _chunker.chunk(tmp_path, raises_on_error=True)
    except RuntimeError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    finally:
        Path(tmp_path).unlink(missing_ok=True)

    return _to_response(raw_chunks)


@app.post("/chunk/url", response_model=ChunkResponse)
async def chunk_url(body: UrlRequest) -> ChunkResponse:
    try:
        raw_chunks = _chunker.chunk(body.url, raises_on_error=True)
    except RuntimeError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return _to_response(raw_chunks)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _to_response(raw_chunks) -> ChunkResponse:
    items = [
        ChunkItem(
            text=rc.text,
            contextualized=rc.contextualized,
            headings=rc.headings,
            captions=rc.captions,
            page_numbers=rc.page_numbers,
            doc_item_refs=rc.doc_item_refs,
        )
        for rc in raw_chunks
    ]
    return ChunkResponse(chunks=items, total=len(items))
