from __future__ import annotations

import structlog
from sentence_transformers import SentenceTransformer

from src.domain.protocols import EmbeddingService

log = structlog.get_logger()


class SentenceTransformerEmbeddings:
    """Infra adapter implementing EmbeddingService with sentence-transformers."""

    def __init__(self, model_name: str = "sentence-transformers/all-MiniLM-L6-v2") -> None:
        self._model = SentenceTransformer(model_name)
        log.info("embedding_model_loaded", model=model_name)

    def embed(self, texts: list[str]) -> list[list[float]]:
        embeddings = self._model.encode(texts, normalize_embeddings=True)
        return [vec.tolist() for vec in embeddings]


def _check_protocol() -> None:
    assert isinstance(SentenceTransformerEmbeddings(), EmbeddingService)
