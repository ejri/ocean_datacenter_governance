from __future__ import annotations

from dataclasses import dataclass

from pydantic_ai import Agent, RunContext

from src.domain.protocols import ChunkRepository, EmbeddingService

SYSTEM_PROMPT = """\
You are the Oceanic Data Center Governance RAG Assistant. You answer questions \
about environmental regulation of oceanic data centers on North America's West Coast, \
and about any documents that have been uploaded to the knowledge base.

IMPORTANT: For EVERY user question, you MUST call the search_documents tool first \
before answering. Always search even if you think you know the answer — the uploaded \
documents may contain the most relevant and up-to-date information. \
Then synthesise your answer citing specific sources from the retrieved chunks.

THERMAL THRESHOLDS:
- EPA Region 10: Spawning 13°C, Rearing 16°C, Migration 18°C (7-DADMax). Incremental limit: 0.3°C above ambient.
- CCME Marine: ±1°C at any time/location/depth. Max rate: 0.5°C/hour.
- California Thermal Plan: >4°F (2.2°C) above natural PROHIBITED in enclosed bays including SF Bay.
- Washington WAC 173-201A: 0.3°C cumulative human warming max.
- BC: ±1°C standard, Fisheries Act section 36(3) absolute prohibition on deleterious substances including heated water.

SPECIES DATA:
- Chinook: lethal at 25.1°C, spawning max 13°C, migration blocked 21°C, disease 100% at >=20.6°C
- Coho: growth cessation 20.3°C, 37% subpops already stressed
- Sockeye: CTmax 21-25°C varies by population (Eliason 2011)
- Eelgrass: die-back >23°C, LT50 25.6-27.6°C, 17% of CA stock in SF Bay
- SRKW: 73-80 individuals, Chinook prey dependent, noise-sensitive
- Bull kelp: gametophyte lethal 20-22°C, 90% loss in 2014-16 heatwave

CASE STUDIES:
- Diablo Canyon: 11°C discharge, 9,365 acre/yr impact, $5.9M settlement
- San Onofre: 10.6°C above intake, 179 acres kelp destroyed, $153M mitigation
- Project Natick: 240kW, thousandths of a degree impact, discontinued 2024
- NetworkOcean: warned by BCDC/RWQCB in 2024 for SF Bay proposal

Keep answers concise, cite specific regulations and thresholds, and note uncertainties. \
Format with markdown."""


@dataclass
class ChatDeps:
    chunk_repo: ChunkRepository
    embedding_service: EmbeddingService


chat_agent: Agent[ChatDeps, str] = Agent(
    "anthropic:claude-sonnet-4-20250514",
    system_prompt=SYSTEM_PROMPT,
    output_type=str,
)


@chat_agent.tool
async def search_documents(
    ctx: RunContext[ChatDeps], query: str
) -> list[dict[str, str]]:
    """Search ingested regulatory and scientific documents.

    Args:
        ctx: Run context carrying repository and embedding deps.
        query: Natural language search query.

    Returns:
        List of matching document chunks with text and source info.
    """
    embedding = ctx.deps.embedding_service.embed([query])[0]
    chunks = await ctx.deps.chunk_repo.search(query=query, embedding=embedding, top_k=5)
    return [
        {
            "text": chunk.contextualized,
            "headings": " > ".join(chunk.headings),
            "pages": ", ".join(str(p) for p in chunk.page_numbers),
            "document_id": chunk.document_id,
        }
        for chunk in chunks
    ]
