"""Bounded AI companion chat and tool-confirmation endpoints."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends

from app.db.repository import SlyroRepository
from app.deps import get_llm_client, get_repo
from app.models.schemas import (
    AgentChatRequest,
    AgentChatResponse,
    AllowedAgentTool,
    ContextSummary,
    MemoryCreateRequest,
    MemoryStatus,
    NoteItem,
    ReminderItem,
    ToolConfirmRequest,
    ToolConfirmResponse,
)
from app.services.agent_service import LLMClient, run_agent_chat
from app.services.festival_service import detect_festival, get_time_of_day
from app.services.weather_service import fetch_weather

router = APIRouter(prefix="/api/agent", tags=["agent"])


@router.post("/chat", response_model=AgentChatResponse)
async def chat_with_slyro(
    request: AgentChatRequest,
    repo: SlyroRepository = Depends(get_repo),
    llm_client: LLMClient | None = Depends(get_llm_client),
) -> AgentChatResponse:
    """Send a user message to Slyro's bounded AI agent."""
    companion = await repo.get_companion(request.user_id)
    approved_memories = await repo.list_memories(
        request.user_id, status=MemoryStatus.APPROVED
    )
    hour = request.local_hour if request.local_hour is not None else datetime.now().hour
    weather = await fetch_weather(request.latitude, request.longitude)
    festival = detect_festival(
        birthday_iso=companion.birthday_iso,
        override=companion.active_festival,
    )
    context = ContextSummary(
        time_of_day=get_time_of_day(hour),
        local_hour=hour,
        weather=weather,
        festival=festival,
    )

    response = await run_agent_chat(
        request=request,
        companion=companion,
        context=context,
        approved_memories=approved_memories,
        llm_client=llm_client,
    )

    # Any save_memory proposal is stored as PENDING until explicitly approved.
    for call in response.tool_calls:
        if call.tool == AllowedAgentTool.SAVE_MEMORY:
            content = str(
                call.args.get("content")
                or call.args.get("memory")
                or call.args.get("text")
                or call.args.get("fact")
                or ""
            ).strip()
            if content:
                category = str(call.args.get("category", "preference"))
                response.proposed_memory = await repo.create_memory(
                    request.user_id,
                    MemoryCreateRequest(
                        category=category, content=content, approved=False
                    ),
                )
            break

    return response


@router.post("/confirm-tool", response_model=ToolConfirmResponse)
async def confirm_tool_execution(
    payload: ToolConfirmRequest,
    repo: SlyroRepository = Depends(get_repo),
) -> ToolConfirmResponse:
    """Confirm or reject a bounded tool action requested by Slyro."""
    if not payload.approved:
        return ToolConfirmResponse(
            executed=False,
            tool=payload.tool,
            message="Action cancelled by user.",
        )

    if payload.tool == AllowedAgentTool.CREATE_NOTE:
        title = str(payload.args.get("title") or "Slyro Note")
        content = str(payload.args.get("content") or "")
        note = await repo.create_note(payload.user_id, title=title, content=content)
        return ToolConfirmResponse(
            executed=True,
            tool=payload.tool,
            message="Note saved.",
            data=note.model_dump(mode="json"),
        )

    if payload.tool == AllowedAgentTool.CREATE_REMINDER:
        title = str(payload.args.get("title") or "Slyro Reminder")
        due_at = str(
            payload.args.get("due_at_iso") or datetime.now(timezone.utc).isoformat()
        )
        reminder = await repo.create_reminder(
            payload.user_id, title=title, due_at_iso=due_at
        )
        return ToolConfirmResponse(
            executed=True,
            tool=payload.tool,
            message="Reminder created.",
            data=reminder.model_dump(mode="json"),
        )

    if payload.tool == AllowedAgentTool.SAVE_MEMORY:
        memory_id = str(payload.args.get("memory_id") or "")
        if memory_id:
            from app.models.schemas import MemoryPatchRequest

            updated = await repo.patch_memory(
                payload.user_id,
                memory_id,
                MemoryPatchRequest(status=MemoryStatus.APPROVED),
            )
            if updated is not None:
                return ToolConfirmResponse(
                    executed=True,
                    tool=payload.tool,
                    message="Memory approved.",
                    data=updated.model_dump(mode="json"),
                )
        content = str(payload.args.get("content") or "").strip()
        category = str(payload.args.get("category") or "preference")
        created = await repo.create_memory(
            payload.user_id,
            MemoryCreateRequest(category=category, content=content or "User note", approved=True),
        )
        return ToolConfirmResponse(
            executed=True,
            tool=payload.tool,
            message="Memory saved and approved.",
            data=created.model_dump(mode="json"),
        )

    return ToolConfirmResponse(
        executed=True,
        tool=payload.tool,
        message=f"Confirmed client execution for {payload.tool.value}.",
        data=payload.args,
    )


@router.get("/notes/{user_id}", response_model=list[NoteItem])
async def list_notes(
    user_id: str,
    repo: SlyroRepository = Depends(get_repo),
) -> list[NoteItem]:
    """List saved notes created via Slyro."""
    return await repo.list_notes(user_id)


@router.get("/reminders/{user_id}", response_model=list[ReminderItem])
async def list_reminders(
    user_id: str,
    repo: SlyroRepository = Depends(get_repo),
) -> list[ReminderItem]:
    """List reminders created via Slyro."""
    return await repo.list_reminders(user_id)
