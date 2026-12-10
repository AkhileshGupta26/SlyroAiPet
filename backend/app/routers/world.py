"""Floating island world and app portal endpoints."""

from fastapi import APIRouter, Depends

from app.db.repository import SlyroRepository
from app.deps import get_repo
from app.models.schemas import WorldState, WorldUpdateRequest

router = APIRouter(prefix="/api/world", tags=["world"])


@router.get("/{user_id}", response_model=WorldState)
async def get_world(
    user_id: str,
    repo: SlyroRepository = Depends(get_repo),
) -> WorldState:
    """Fetch the user's floating island decorations and app portals."""
    return await repo.get_world(user_id)


@router.put("/{user_id}", response_model=WorldState)
async def update_world(
    user_id: str,
    payload: WorldUpdateRequest,
    repo: SlyroRepository = Depends(get_repo),
) -> WorldState:
    """Persist updated island decorations and/or app portals."""
    return await repo.update_world(user_id, payload)
