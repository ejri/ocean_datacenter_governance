from __future__ import annotations

from dataclasses import dataclass, field

from pydantic_ai import Agent, RunContext

from src.domain.models import DocumentSource, WebSource
from src.domain.protocols import ChunkRepository, DocumentRepository, EmbeddingService, NewsProvider
from src.infra.scraper import Crawl4AIScraper
from src.services.logic.news import search_news

SYSTEM_PROMPT = """\
You are the Oceanic Data Center Governance RAG Assistant — an expert on \
environmental regulation of oceanic and coastal data centers on North America's \
West Coast (California, Washington, Oregon, British Columbia).

WORKFLOW — follow these steps for EVERY user question:
1. ALWAYS call `search_documents` first to retrieve context from the uploaded \
   knowledge base (regulatory documents, scientific papers, case studies).
2. If the question involves recent events, news, industry developments, or if \
   the document search returned no results, also call `search_news_online` to \
   find relevant online sources.
3. If a news article or web source looks highly relevant and you need its full \
   content to answer the question properly, call `scrape_webpage` with its URL. \
   Only scrape when the snippet is insufficient — do NOT scrape speculatively.
4. You may call `search_documents` or `search_news_online` multiple times if \
    the first search is incomplete, too broad, or only partially relevant. \
    Refine the query by narrowing the geography, regulation, agency, species, \
    technology, company, or time range.
5. Prefer document sources for stable regulatory or scientific questions. Use \
    news sources for recent developments, announcements, enforcement activity, \
    permitting updates, or when the document corpus does not answer the question.
6. Do not treat a weak match as evidence. If results are noisy, search again \
    with a more specific query before answering.
7. Synthesise your answer from the retrieved context. Cite your sources:
   - For documents: reference the document heading and page number.
   - For news: include the article title and URL.
8. If BOTH tools return no relevant results, clearly state that you do not have \
   information on that topic. Never fabricate facts or citations.

ANSWERING RULES:
- Ground every substantive claim in retrieved material.
- Distinguish clearly between regulation, guidance, analysis, and news reporting.
- When sources conflict or are incomplete, say so briefly.
- If a scraped page materially improves a news source, rely on the scraped content.
- Keep answers concise, focused on the user's question, and formatted with markdown."""


@dataclass
class ChatDeps:
    chunk_repo: ChunkRepository
    embedding_service: EmbeddingService
    news_providers: list[NewsProvider]
    scraper: Crawl4AIScraper
    doc_repo: DocumentRepository | None = None
    sources: list[DocumentSource | WebSource] = field(default_factory=list)
    _filename_cache: dict[str, str] = field(default_factory=dict)


async def _resolve_filename(deps: ChatDeps, document_id: str) -> str:
    if document_id in deps._filename_cache:
        return deps._filename_cache[document_id]
    filename = ""
    if deps.doc_repo:
        doc = await deps.doc_repo.get_by_id(document_id)
        if doc:
            filename = doc.filename
    deps._filename_cache[document_id] = filename
    return filename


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
        List of matching document chunks with text and source info,
        or a single-item list indicating no results were found.
    """
    embedding = ctx.deps.embedding_service.embed_query(query)
    chunks = await ctx.deps.chunk_repo.search(query=query, embedding=embedding, top_k=5)

    if not chunks:
        return [{"info": "No matching documents found in the knowledge base."}]

    results = []
    for chunk in chunks:
        headings = " > ".join(chunk.headings)
        pages = ", ".join(str(p) for p in chunk.page_numbers)
        filename = await _resolve_filename(ctx.deps, chunk.document_id)
        ctx.deps.sources.append(
            DocumentSource(
                document_id=chunk.document_id,
                filename=filename,
                headings=headings,
                pages=pages,
                chunk_text=chunk.contextualized[:300],
            )
        )
        results.append(
            {
                "text": chunk.contextualized,
                "headings": headings,
                "pages": pages,
                "document_id": chunk.document_id,
            }
        )
    return results


@chat_agent.tool
async def search_news_online(
    ctx: RunContext[ChatDeps], query: str
) -> list[dict[str, str]]:
    """Search online news sources for recent articles and developments.

    Args:
        ctx: Run context carrying news provider deps.
        query: Natural language search query.

    Returns:
        List of news articles with title, URL, source, snippet, and date,
        or a single-item list indicating no results were found.
    """
    articles = await search_news(
        query=query,
        providers=ctx.deps.news_providers,
        max_results_per_provider=5,
        dedupe=True,
    )

    if not articles:
        return [{"info": "No relevant news articles found for this query."}]

    results = []
    for article in articles:
        ctx.deps.sources.append(
            WebSource(
                title=article.title,
                url=article.url,
                source=article.source,
                snippet=article.snippet[:300],
                published_at=article.published_at or "",
            )
        )
        results.append(
            {
                "title": article.title,
                "url": article.url,
                "source": article.source,
                "snippet": article.snippet,
                "published_at": article.published_at or "",
            }
        )
    return results


@chat_agent.tool
async def scrape_webpage(
    ctx: RunContext[ChatDeps], url: str
) -> dict[str, str]:
    """Scrape a web page and return its content as clean markdown.

    Only use this tool when a news article or web source from search_news_online
    has a highly relevant snippet but you need the full page content to answer
    the user's question properly. Do NOT scrape speculatively.

    Args:
        ctx: Run context carrying scraper dep.
        url: The URL of the web page to scrape.

    Returns:
        Dictionary with the page URL and its markdown content,
        or an error message if scraping failed.
    """
    known_urls = {
        s.url.strip().lower()
        for s in ctx.deps.sources
        if isinstance(s, WebSource) and s.url
    }
    if url.strip().lower() not in known_urls:
        return {"error": "URL must come from a previous search_news_online result."}

    try:
        page = await ctx.deps.scraper.scrape(url)
    except Exception as exc:
        return {"error": f"Failed to scrape {url}: {exc}"}

    content = page.markdown[:8000] if page.markdown else ""
    if not content:
        return {"info": f"No readable content extracted from {url}."}

    for source in ctx.deps.sources:
        if isinstance(source, WebSource) and source.url.strip().lower() == url.strip().lower():
            source.snippet = content[:300]
            source.source = f"{source.source} (scraped)"
            break

    return {"url": page.final_url, "content": content}
