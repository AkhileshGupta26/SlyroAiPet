"""Companion profile and wearables endpoints."""

from fastapi import APIRouter, Depends

from app.db.repository import SlyroRepository
from app.deps import get_repo
from app.models.schemas import CompanionPatchRequest, CompanionProfile

router = APIRouter(prefix="/api/companion", tags=["companion"])


@router.get("/{user_id}", response_model=CompanionProfile)
async def get_companion(
    user_id: str,
    repo: SlyroRepository = Depends(get_repo),
) -> CompanionProfile:
    """Fetch or initialize the user's Slyro companion profile."""
    return await repo.get_companion(user_id)


@router.patch("/{user_id}", response_model=CompanionProfile)
async def update_companion(
    user_id: str,
    patch: CompanionPatchRequest,
    repo: SlyroRepository = Depends(get_repo),
) -> CompanionProfile:
    """Update Slyro's name, emotion, wearables (hat, headphones, wand), or festival mode."""
    return await repo.patch_companion(user_id, patch)
