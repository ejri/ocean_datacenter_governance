from __future__ import annotations

import os

import structlog

from src.domain.models import ChatMessage
from src.domain.protocols import ChunkRepository, EmbeddingService
from src.services.agents.chat_agent import ChatDeps, chat_agent

log = structlog.get_logger()


def _build_prompt(messages: list[ChatMessage]) -> str:
    lines: list[str] = []
    for message in messages:
        role = message.role.strip().lower()
        if role not in {"user", "assistant", "system"}:
            role = "user"
        lines.append(f"{role}: {message.content.strip()}")
    return "\n\n".join(lines)


async def run_chat(
    messages: list[ChatMessage],
    model: str,
    api_key: str,
    chunk_repo: ChunkRepository,
    embedding_service: EmbeddingService,
) -> str:
    if not api_key:
        raise ValueError("ANTHROPIC_API_KEY is not configured")

    os.environ["ANTHROPIC_API_KEY"] = api_key

    deps = ChatDeps(chunk_repo=chunk_repo, embedding_service=embedding_service)
    prompt = _build_prompt(messages)

    log.info("chat_request", message_count=len(messages), model=model)
    result = await chat_agent.run(prompt, deps=deps)
    log.info("chat_response", output_len=len(result.output))
    return result.output
