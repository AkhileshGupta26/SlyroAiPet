"""Async data repository supporting MongoDB (Motor) and in-memory storage."""

from __future__ import annotations

from datetime import datetime, timezone
import uuid
from typing import Protocol

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from app.config import Settings
from app.models.schemas import (
    CompanionPatchRequest,
    CompanionProfile,
    MemoryCreateRequest,
    MemoryItem,
    MemoryPatchRequest,
    MemoryStatus,
    NoteItem,
    ReminderItem,
    WorldState,
    WorldUpdateRequest,
)


class SlyroRepository(Protocol):
    """Persistence contract for companion, world, memory, notes, and reminders."""

    async def close(self) -> None: ...
    async def get_companion(self, user_id: str) -> CompanionProfile: ...
    async def patch_companion(
        self, user_id: str, patch: CompanionPatchRequest
    ) -> CompanionProfile: ...
    async def get_world(self, user_id: str) -> WorldState: ...
    async def update_world(
        self, user_id: str, update: WorldUpdateRequest
    ) -> WorldState: ...
    async def list_memories(
        self, user_id: str, status: MemoryStatus | None = None
    ) -> list[MemoryItem]: ...
    async def create_memory(
        self, user_id: str, payload: MemoryCreateRequest
    ) -> MemoryItem: ...
    async def patch_memory(
        self, user_id: str, memory_id: str, patch: MemoryPatchRequest
    ) -> MemoryItem | None: ...
    async def delete_memory(self, user_id: str, memory_id: str) -> bool: ...
    async def create_note(self, user_id: str, title: str, content: str) -> NoteItem: ...
    async def list_notes(self, user_id: str) -> list[NoteItem]: ...
    async def create_reminder(
        self, user_id: str, title: str, due_at_iso: str
    ) -> ReminderItem: ...
    async def list_reminders(self, user_id: str) -> list[ReminderItem]: ...


class InMemorySlyroRepository:
    """Thread-safe/async in-memory repository for tests and zero-setup dev."""

    def __init__(self) -> None:
        self._companions: dict[str, CompanionProfile] = {}
        self._worlds: dict[str, WorldState] = {}
        self._memories: dict[str, list[MemoryItem]] = {}
        self._notes: dict[str, list[NoteItem]] = {}
        self._reminders: dict[str, list[ReminderItem]] = {}

    async def close(self) -> None:
        return None

    async def get_companion(self, user_id: str) -> CompanionProfile:
        if user_id not in self._companions:
            self._companions[user_id] = CompanionProfile(user_id=user_id)
        return self._companions[user_id]

    async def patch_companion(
        self, user_id: str, patch: CompanionPatchRequest
    ) -> CompanionProfile:
        current = await self.get_companion(user_id)
        updates = patch.model_dump(exclude_none=True)
        updates["updated_at"] = datetime.now(timezone.utc)
        merged = {**current.model_dump(), **updates}
        updated = CompanionProfile.model_validate(merged)
        self._companions[user_id] = updated
        return updated

    async def get_world(self, user_id: str) -> WorldState:
        if user_id not in self._worlds:
            self._worlds[user_id] = WorldState(user_id=user_id)
        return self._worlds[user_id]

    async def update_world(
        self, user_id: str, update: WorldUpdateRequest
    ) -> WorldState:
        current = await self.get_world(user_id)
        updates = update.model_dump(exclude_none=True)
        updates["updated_at"] = datetime.now(timezone.utc)
        merged = {**current.model_dump(), **updates}
        updated = WorldState.model_validate(merged)
        self._worlds[user_id] = updated
        return updated

    async def list_memories(
        self, user_id: str, status: MemoryStatus | None = None
    ) -> list[MemoryItem]:
        items = self._memories.get(user_id, [])
        if status is None:
            return list(items)
        return [item for item in items if item.status == status]

    async def create_memory(
        self, user_id: str, payload: MemoryCreateRequest
    ) -> MemoryItem:
        item = MemoryItem(
            id=str(uuid.uuid4()),
            user_id=user_id,
            category=payload.category,
            content=payload.content,
            status=MemoryStatus.APPROVED if payload.approved else MemoryStatus.PENDING,
        )
        self._memories.setdefault(user_id, []).append(item)
        return item

    async def patch_memory(
        self, user_id: str, memory_id: str, patch: MemoryPatchRequest
    ) -> MemoryItem | None:
        items = self._memories.get(user_id, [])
        for idx, item in enumerate(items):
            if item.id == memory_id:
                updated = item.model_copy(update=patch.model_dump(exclude_none=True))
                items[idx] = updated
                return updated
        return None

    async def delete_memory(self, user_id: str, memory_id: str) -> bool:
        items = self._memories.get(user_id, [])
        remaining = [item for item in items if item.id != memory_id]
        if len(remaining) == len(items):
            return False
        self._memories[user_id] = remaining
        return True

    async def create_note(self, user_id: str, title: str, content: str) -> NoteItem:
        note = NoteItem(
            id=str(uuid.uuid4()), user_id=user_id, title=title, content=content
        )
        self._notes.setdefault(user_id, []).append(note)
        return note

    async def list_notes(self, user_id: str) -> list[NoteItem]:
        return list(self._notes.get(user_id, []))

    async def create_reminder(
        self, user_id: str, title: str, due_at_iso: str
    ) -> ReminderItem:
        reminder = ReminderItem(
            id=str(uuid.uuid4()),
            user_id=user_id,
            title=title,
            due_at_iso=due_at_iso,
        )
        self._reminders.setdefault(user_id, []).append(reminder)
        return reminder

    async def list_reminders(self, user_id: str) -> list[ReminderItem]:
        return list(self._reminders.get(user_id, []))


class MongoSlyroRepository:
    """MongoDB-backed repository using Motor async collections."""

    def __init__(self, client: AsyncIOMotorClient, db_name: str) -> None:
        self._client = client
        self._db: AsyncIOMotorDatabase = client[db_name]

    async def close(self) -> None:
        self._client.close()

    async def get_companion(self, user_id: str) -> CompanionProfile:
        doc = await self._db["companions"].find_one({"user_id": user_id}, {"_id": 0})
        if doc is None:
            profile = CompanionProfile(user_id=user_id)
            await self._db["companions"].insert_one(profile.model_dump(mode="json"))
            return profile
        return CompanionProfile.model_validate(doc)

    async def patch_companion(
        self, user_id: str, patch: CompanionPatchRequest
    ) -> CompanionProfile:
        current = await self.get_companion(user_id)
        updates = patch.model_dump(exclude_none=True)
        updates["updated_at"] = datetime.now(timezone.utc)
        updated = CompanionProfile.model_validate({**current.model_dump(), **updates})
        await self._db["companions"].replace_one(
            {"user_id": user_id}, updated.model_dump(mode="json"), upsert=True
        )
        return updated

    async def get_world(self, user_id: str) -> WorldState:
        doc = await self._db["worlds"].find_one({"user_id": user_id}, {"_id": 0})
        if doc is None:
            world = WorldState(user_id=user_id)
            await self._db["worlds"].insert_one(world.model_dump(mode="json"))
            return world
        return WorldState.model_validate(doc)

    async def update_world(
        self, user_id: str, update: WorldUpdateRequest
    ) -> WorldState:
        current = await self.get_world(user_id)
        updates = update.model_dump(exclude_none=True)
        updates["updated_at"] = datetime.now(timezone.utc)
        updated = WorldState.model_validate({**current.model_dump(), **updates})
        await self._db["worlds"].replace_one(
            {"user_id": user_id}, updated.model_dump(mode="json"), upsert=True
        )
        return updated

    async def list_memories(
        self, user_id: str, status: MemoryStatus | None = None
    ) -> list[MemoryItem]:
        query: dict[str, str] = {"user_id": user_id}
        if status is not None:
            query["status"] = status.value
        cursor = self._db["memories"].find(query, {"_id": 0})
        docs = await cursor.to_list(length=200)
        return [MemoryItem.model_validate(doc) for doc in docs]

    async def create_memory(
        self, user_id: str, payload: MemoryCreateRequest
    ) -> MemoryItem:
        item = MemoryItem(
            id=str(uuid.uuid4()),
            user_id=user_id,
            category=payload.category,
            content=payload.content,
            status=MemoryStatus.APPROVED if payload.approved else MemoryStatus.PENDING,
        )
        await self._db["memories"].insert_one(item.model_dump(mode="json"))
        return item

    async def patch_memory(
        self, user_id: str, memory_id: str, patch: MemoryPatchRequest
    ) -> MemoryItem | None:
        updates = patch.model_dump(exclude_none=True, mode="json")
        if not updates:
            doc = await self._db["memories"].find_one(
                {"user_id": user_id, "id": memory_id}, {"_id": 0}
            )
            return MemoryItem.model_validate(doc) if doc else None

        doc = await self._db["memories"].find_one_and_update(
            {"user_id": user_id, "id": memory_id},
            {"$set": updates},
            projection={"_id": 0},
            return_document=True,
        )
        return MemoryItem.model_validate(doc) if doc else None

    async def delete_memory(self, user_id: str, memory_id: str) -> bool:
        result = await self._db["memories"].delete_one(
            {"user_id": user_id, "id": memory_id}
        )
        return result.deleted_count > 0

    async def create_note(self, user_id: str, title: str, content: str) -> NoteItem:
        note = NoteItem(
            id=str(uuid.uuid4()), user_id=user_id, title=title, content=content
        )
        await self._db["notes"].insert_one(note.model_dump(mode="json"))
        return note

    async def list_notes(self, user_id: str) -> list[NoteItem]:
        docs = await self._db["notes"].find({"user_id": user_id}, {"_id": 0}).to_list(100)
        return [NoteItem.model_validate(doc) for doc in docs]

    async def create_reminder(
        self, user_id: str, title: str, due_at_iso: str
    ) -> ReminderItem:
        reminder = ReminderItem(
            id=str(uuid.uuid4()),
            user_id=user_id,
            title=title,
            due_at_iso=due_at_iso,
        )
        await self._db["reminders"].insert_one(reminder.model_dump(mode="json"))
        return reminder

    async def list_reminders(self, user_id: str) -> list[ReminderItem]:
        docs = await self._db["reminders"].find({"user_id": user_id}, {"_id": 0}).to_list(100)
        return [ReminderItem.model_validate(doc) for doc in docs]


async def create_repository(settings: Settings) -> SlyroRepository:
    """Create the configured storage repository, with auto fallback to memory."""
    mode = settings.storage_backend.lower()
    if mode == "memory":
        return InMemorySlyroRepository()

    client = AsyncIOMotorClient(
        settings.mongodb_uri, serverSelectionTimeoutMS=1500
    )
    try:
        await client.admin.command("ping")
        return MongoSlyroRepository(client=client, db_name=settings.mongodb_db_name)
    except Exception:
        client.close()
        if mode == "mongo":
            raise
        return InMemorySlyroRepository()
