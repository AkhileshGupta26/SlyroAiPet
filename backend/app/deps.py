"""Shared FastAPI dependency helpers."""

from fastapi import Request

from app.db.repository import SlyroRepository
from app.services.agent_service import LLMClient


def get_repo(request: Request) -> SlyroRepository:
    """Return the active repository from application state."""
    return request.app.state.repo


def get_llm_client(request: Request) -> LLMClient | None:
    """Return an optional injected LLM client (used for testing)."""
    return getattr(request.app.state, "llm_client", None)
