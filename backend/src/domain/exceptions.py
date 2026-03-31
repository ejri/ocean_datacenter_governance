class DocumentNotFoundError(Exception):
    def __init__(self, document_id: str) -> None:
        self.document_id = document_id
        super().__init__(f"Document {document_id} not found")


class ChunkingError(Exception):
    def __init__(self, source: str, reason: str) -> None:
        self.source = source
        self.reason = reason
        super().__init__(f"Failed to chunk '{source}': {reason}")


class SearchError(Exception):
    def __init__(self, query: str, reason: str) -> None:
        self.query = query
        self.reason = reason
        super().__init__(f"Search failed for '{query}': {reason}")


class EmbeddingError(Exception):
    def __init__(self, reason: str) -> None:
        self.reason = reason
        super().__init__(f"Embedding failed: {reason}")
