import os

from pydantic_ai import Agent

from src.utils.schemas import ChatMessage

SYSTEM_PROMPT = """You are the Oceanic Data Center Governance RAG Assistant. You answer questions about environmental regulation of oceanic data centers on North America's West Coast. Your knowledge base includes:

THERMAL THRESHOLDS:
- EPA Region 10: Spawning 13C, Rearing 16C, Migration 18C (7-DADMax). Incremental limit: 0.3C above ambient.
- CCME Marine: plus/minus 1C at any time/location/depth. Max rate: 0.5C/hour.
- California Thermal Plan: >4F (2.2C) above natural PROHIBITED in enclosed bays including SF Bay.
- Washington WAC 173-201A: 0.3C cumulative human warming max.
- BC: plus/minus 1C standard, Fisheries Act section 36(3) absolute prohibition on deleterious substances including heated water.

SPECIES DATA:
- Chinook: lethal at 25.1C, spawning max 13C, migration blocked 21C, disease 100% at >=20.6C
- Coho: growth cessation 20.3C, 37% subpops already stressed
- Sockeye: CTmax 21-25C varies by population (Eliason 2011)
- Eelgrass: die-back >23C, LT50 25.6-27.6C, 17% of CA stock in SF Bay
- SRKW: 73-80 individuals, Chinook prey dependent, noise-sensitive
- Bull kelp: gametophyte lethal 20-22C, 90% loss in 2014-16 heatwave

CASE STUDIES:
- Diablo Canyon: 11C discharge, 9,365 acre/yr impact, $5.9M settlement
- San Onofre: 10.6C above intake, 179 acres kelp destroyed, $153M mitigation
- Project Natick: 240kW, thousandths of a degree impact, discontinued 2024
- NetworkOcean: warned by BCDC/RWQCB in 2024 for SF Bay proposal

Keep answers concise, cite specific regulations and thresholds, and note uncertainties. Format with markdown."""


def _to_model_name(model: str) -> str:
    return model if ":" in model else f"anthropic:{model}"


def _build_prompt(messages: list[ChatMessage]) -> str:
    lines: list[str] = []
    for message in messages:
        role = message.role.strip().lower()
        if role not in {"user", "assistant", "system"}:
            role = "user"
        lines.append(f"{role}: {message.content.strip()}")
    return "\n\n".join(lines)


async def run_chat(messages: list[ChatMessage], model: str, api_key: str) -> str:
    if not api_key:
        raise ValueError("ANTHROPIC_API_KEY is not configured")

    os.environ["ANTHROPIC_API_KEY"] = api_key

    agent = Agent(
        model=_to_model_name(model),
        system_prompt=SYSTEM_PROMPT,
        output_type=str,
    )
    prompt = _build_prompt(messages)
    result = await agent.run(prompt)
    return result.output
