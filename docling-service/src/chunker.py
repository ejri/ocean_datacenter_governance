from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from typing import Any, Iterator, Union

from docling.chunking import HybridChunker
from docling.datamodel.base_models import InputFormat
from docling.datamodel.pipeline_options import PdfPipelineOptions
from docling.document_converter import DocumentConverter, PdfFormatOption
from docling_core.transforms.chunker import HierarchicalChunker
from docling_core.transforms.chunker.base import BaseChunk
from docling_core.transforms.chunker.tokenizer.huggingface import HuggingFaceTokenizer


class ChunkerStrategy(str, Enum):
    HYBRID = "hybrid"
    HIERARCHICAL = "hierarchical"


@dataclass
class HybridChunkerConfig:
    tokenizer_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    max_tokens: int | None = None
    merge_peers: bool = True


@dataclass
class HierarchicalChunkerConfig:
    merge_list_items: bool = True


@dataclass
class RawDocumentChunk:
    text: str
    contextualized: str
    headings: list[str] = field(default_factory=list)
    captions: list[str] = field(default_factory=list)
    page_numbers: list[int] = field(default_factory=list)
    doc_item_refs: list[str] = field(default_factory=list)
    metadata: dict[str, Any] = field(default_factory=dict)


class DoclingSemanticChunker:
    """Wraps Docling document conversion and chunking."""

    def __init__(
        self,
        strategy: ChunkerStrategy = ChunkerStrategy.HYBRID,
        hybrid_config: HybridChunkerConfig | None = None,
        hierarchical_config: HierarchicalChunkerConfig | None = None,
        converter_kwargs: dict[str, Any] | None = None,
    ) -> None:
        self.strategy = strategy
        self.hybrid_config = hybrid_config or HybridChunkerConfig()
        self.hierarchical_config = hierarchical_config or HierarchicalChunkerConfig()
        self._converter = self._build_converter(converter_kwargs or {})
        self._chunker = self._build_chunker()

    @staticmethod
    def _build_converter(extra_kwargs: dict[str, Any]) -> DocumentConverter:
        pdf_options = PdfPipelineOptions(do_ocr=False)
        return DocumentConverter(
            format_options={
                InputFormat.PDF: PdfFormatOption(pipeline_options=pdf_options),
            },
            **extra_kwargs,
        )

    def _build_tokenizer(self):
        cfg = self.hybrid_config
        kwargs: dict[str, Any] = {"model_name": cfg.tokenizer_model}
        if cfg.max_tokens is not None:
            kwargs["max_tokens"] = cfg.max_tokens
        return HuggingFaceTokenizer.from_pretrained(**kwargs)

    def _build_chunker(self):
        if self.strategy == ChunkerStrategy.HYBRID:
            return HybridChunker(
                tokenizer=self._build_tokenizer(),
                merge_peers=self.hybrid_config.merge_peers,
            )
        if self.strategy == ChunkerStrategy.HIERARCHICAL:
            return HierarchicalChunker(
                merge_list_items=self.hierarchical_config.merge_list_items,
            )
        raise ValueError(f"Unknown chunking strategy: {self.strategy}")

    @staticmethod
    def _extract_page_numbers(chunk: BaseChunk) -> list[int]:
        pages: set[int] = set()
        for item in chunk.meta.doc_items:
            if hasattr(item, "prov") and item.prov:
                for prov in item.prov:
                    if hasattr(prov, "page_no") and prov.page_no is not None:
                        pages.add(prov.page_no)
        return sorted(pages)

    @staticmethod
    def _safe_metadata(chunk: BaseChunk) -> dict[str, Any]:
        try:
            return chunk.meta.model_dump()
        except Exception:
            return {}

    def _to_raw_chunk(self, raw: BaseChunk) -> RawDocumentChunk:
        return RawDocumentChunk(
            text=raw.text,
            contextualized=self._chunker.contextualize(chunk=raw),
            headings=list(raw.meta.headings or []),
            captions=list(raw.meta.captions or []),
            page_numbers=self._extract_page_numbers(raw),
            doc_item_refs=[it.self_ref for it in raw.meta.doc_items],
            metadata=self._safe_metadata(raw),
        )

    def chunk(
        self,
        source: Union[str, Path],
        raises_on_error: bool = True,
    ) -> list[RawDocumentChunk]:
        try:
            result = self._converter.convert(str(source))
        except Exception as exc:
            if raises_on_error:
                raise RuntimeError(f"Docling failed to convert '{source}': {exc}") from exc
            return []
        dl_doc = result.document
        return [self._to_raw_chunk(raw) for raw in self._chunker.chunk(dl_doc=dl_doc)]

    def chunk_iter(self, source: Union[str, Path]) -> Iterator[RawDocumentChunk]:
        result = self._converter.convert(str(source))
        dl_doc = result.document
        for raw in self._chunker.chunk(dl_doc=dl_doc):
            yield self._to_raw_chunk(raw)
