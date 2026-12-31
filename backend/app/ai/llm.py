from __future__ import annotations

from dataclasses import dataclass
import logging
from app.ai.rag import RetrievedPassage
from app.config import get_settings

logger = logging.getLogger(__name__)


@dataclass
class LlmSuggestionResult:
    status: str  # "available" | "unavailable"
    model: str | None
    suggestion: str | None
    message: str | None


def generate_grounded_suggestion(
    prompt_context: str,
    passages: list[RetrievedPassage],
) -> LlmSuggestionResult:
    """Generate an evidence-grounded suggestion via Gemini if configured; never fabricate."""
    settings = get_settings()
    api_key = (settings.gemini_api_key or "").strip()
    if not api_key:
        return LlmSuggestionResult(
            status="unavailable",
            model=None,
            suggestion=None,
            message="Gemini API key not configured (GEMINI_API_KEY is unset). Deterministic classification and RAG citations remain active.",
        )

    citations_block = (
        "\n".join(
            f"- [{p.doc_name} | p. {p.page} | score {p.relevance_score:.2f}]: {p.excerpt}"
            for p in passages
        )
        if passages
        else "No approved policy passages exceeded the relevance threshold."
    )

    full_prompt = (
        "You are an operations decision-support assistant for DAKH OpsGuard AI.\n"
        "Provide a concise, actionable resolution suggestion for the human operator.\n"
        "Rules:\n"
        "1. Ground your response ONLY in the context and approved policy excerpts below.\n"
        "2. Cite document names and page numbers when referencing a policy.\n"
        "3. If policy evidence is missing or insufficient, state that clearly and do not invent policy rules.\n\n"
        f"CONTEXT:\n{prompt_context}\n\n"
        f"APPROVED POLICY EXCERPTS:\n{citations_block}\n"
    )

    try:
        from google import genai

        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=full_prompt,
        )
        text = (getattr(response, "text", None) or "").strip()
        if not text:
            return LlmSuggestionResult(
                status="unavailable",
                model=settings.gemini_model,
                suggestion=None,
                message="Gemini returned an empty response.",
            )
        return LlmSuggestionResult(
            status="available",
            model=settings.gemini_model,
            suggestion=text,
            message=None,
        )
    except Exception as exc:
        logger.warning("Gemini call failed: %s", exc)
        return LlmSuggestionResult(
            status="unavailable",
            model=settings.gemini_model,
            suggestion=None,
            message=f"Gemini service unavailable: {exc}",
        )
