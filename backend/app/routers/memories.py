"""User-controlled persistent memory endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Query

from app.db.repository import SlyroRepository
from app.deps import get_repo
from app.models.schemas import (
    MemoryCreateRequest,
    MemoryItem,
    MemoryPatchRequest,
    MemoryStatus,
)

router = APIRouter(prefix="/api/memories", tags=["memories"])


@router.get("/{user_id}", response_model=list[MemoryItem])
async def list_memories(
    user_id: str,
    status: MemoryStatus | None = Query(default=None),
    repo: SlyroRepository = Depends(get_repo),
) -> list[MemoryItem]:
    """List user memories, optionally filtered by pending or approved status."""
    return await repo.list_memories(user_id, status=status)


@router.post("/{user_id}", response_model=MemoryItem, status_code=201)
async def create_memory(
    user_id: str,
    payload: MemoryCreateRequest,
    repo: SlyroRepository = Depends(get_repo),
) -> MemoryItem:
    """Create a pending or approved user memory."""
    return await repo.create_memory(user_id, payload)


@router.patch("/{user_id}/{memory_id}", response_model=MemoryItem)
async def patch_memory(
    user_id: str,
    memory_id: str,
    patch: MemoryPatchRequest,
    repo: SlyroRepository = Depends(get_repo),
) -> MemoryItem:
    """Edit or approve a memory item."""
    updated = await repo.patch_memory(user_id, memory_id, patch)
    if updated is None:
        raise HTTPException(status_code=404, detail="Memory not found")
    return updated


@router.delete("/{user_id}/{memory_id}")
async def delete_memory(
    user_id: str,
    memory_id: str,
    repo: SlyroRepository = Depends(get_repo),
) -> dict[str, bool]:
    """Delete a memory item."""
    deleted = await repo.delete_memory(user_id, memory_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Memory not found")
    return {"deleted": True}
