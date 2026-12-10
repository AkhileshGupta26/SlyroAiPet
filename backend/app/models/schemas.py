"""Pydantic schemas for SLYRO backend API and persistence."""

from datetime import datetime, timezone
from enum import Enum
from typing import Any
from pydantic import BaseModel, Field


class SlyroEmotion(str, Enum):
    IDLE = "idle"
    WALKING = "walking"
    HAPPY = "happy"
    EXCITED = "excited"
    LOVE = "love"
    CURIOUS = "curious"
    SHY = "shy"
    THINKING = "thinking"
    TALKING = "talking"
    SLEEPING = "sleeping"
    SAD = "sad"
    ANGRY = "angry"
    ANNOYED = "annoyed"
    DIZZY = "dizzy"
    BORED = "bored"
    DANCING = "dancing"
    PLAYING_MUSIC = "playing_music"
    CASTING_MAGIC = "casting_magic"
    CELEBRATING = "celebrating"


class AppearanceStyle(str, Enum):
    NEBULA_PURPLE = "nebula_purple"
    ELECTRIC_AZURE = "electric_azure"
    STARLIGHT_VIOLET = "starlight_violet"


class IslandRoom(str, Enum):
    ISLAND_HUB = "island_hub"
    BEDROOM = "bedroom"
    GARDEN = "garden"
    MUSIC_ROOM = "music_room"
    LIBRARY = "library"


class FestivalTheme(str, Enum):
    NONE = "none"
    HOLI = "holi"
    DIWALI = "diwali"
    BIRTHDAY = "birthday"
    CHRISTMAS = "christmas"
    NEW_YEAR = "new_year"


class AllowedAgentTool(str, Enum):
    SET_TIMER = "set_timer"
    CREATE_REMINDER = "create_reminder"
    CREATE_NOTE = "create_note"
    GET_WEATHER = "get_weather"
    OPEN_APP_PORTAL = "open_app_portal"
    TRIGGER_MAGIC_SPELL = "trigger_magic_spell"
    PLAY_INSTRUMENT = "play_instrument"
    SAVE_MEMORY = "save_memory"


class EquippedWearables(BaseModel):
    hat: str | None = None
    headphones: str | None = None
    wand: str = "starlight_wand"
    outfit: str | None = None
    utility: str = "wand"


class CompanionProfile(BaseModel):
    id: str = "default"
    user_id: str = "local-user"
    name: str = "Slyro"
    appearance: AppearanceStyle = AppearanceStyle.NEBULA_PURPLE
    emotion: SlyroEmotion = SlyroEmotion.IDLE
    energy: int = Field(default=85, ge=0, le=100)
    affection: int = Field(default=70, ge=0, le=100)
    level: int = Field(default=1, ge=1)
    wearables: EquippedWearables = Field(default_factory=EquippedWearables)
    active_room: IslandRoom = IslandRoom.ISLAND_HUB
    active_festival: FestivalTheme = FestivalTheme.NONE
    birthday_iso: str | None = None  # YYYY-MM-DD
    personality_tone: str = "playful, warm, magical"
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CompanionPatchRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=32)
    appearance: AppearanceStyle | None = None
    emotion: SlyroEmotion | None = None
    energy: int | None = Field(default=None, ge=0, le=100)
    affection: int | None = Field(default=None, ge=0, le=100)
    wearables: EquippedWearables | None = None
    active_room: IslandRoom | None = None
    active_festival: FestivalTheme | None = None
    birthday_iso: str | None = None
    personality_tone: str | None = Field(default=None, max_length=120)


class WorldDecoration(BaseModel):
    id: str
    item_type: str
    label: str
    room: IslandRoom
    x: float = Field(ge=0.0, le=1.0)
    y: float = Field(ge=0.0, le=1.0)


class AppPortal(BaseModel):
    id: str
    package_name: str
    label: str
    room: IslandRoom = IslandRoom.ISLAND_HUB
    x: float = Field(default=0.5, ge=0.0, le=1.0)
    y: float = Field(default=0.5, ge=0.0, le=1.0)
    portal_color: str = "#38BDF8"


class WorldState(BaseModel):
    user_id: str = "local-user"
    unlocked_rooms: list[IslandRoom] = Field(
        default_factory=lambda: [
            IslandRoom.ISLAND_HUB,
            IslandRoom.BEDROOM,
            IslandRoom.GARDEN,
            IslandRoom.MUSIC_ROOM,
            IslandRoom.LIBRARY,
        ]
    )
    decorations: list[WorldDecoration] = Field(default_factory=list)
    portals: list[AppPortal] = Field(default_factory=list)
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class WorldUpdateRequest(BaseModel):
    decorations: list[WorldDecoration] | None = None
    portals: list[AppPortal] | None = None


class MemoryStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"


class MemoryItem(BaseModel):
    id: str
    user_id: str = "local-user"
    category: str = "preference"
    content: str = Field(min_length=1, max_length=280)
    status: MemoryStatus = MemoryStatus.PENDING
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class MemoryCreateRequest(BaseModel):
    category: str = Field(default="preference", max_length=40)
    content: str = Field(min_length=1, max_length=280)
    approved: bool = False


class MemoryPatchRequest(BaseModel):
    content: str | None = Field(default=None, min_length=1, max_length=280)
    category: str | None = Field(default=None, max_length=40)
    status: MemoryStatus | None = None


class NoteItem(BaseModel):
    id: str
    user_id: str = "local-user"
    title: str
    content: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ReminderItem(BaseModel):
    id: str
    user_id: str = "local-user"
    title: str
    due_at_iso: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class WeatherInfo(BaseModel):
    condition: str  # clear, cloudy, rain, storm, snow, fog
    temperature_c: float | None = None
    apparent_temperature_c: float | None = None
    wind_speed_kmh: float | None = None
    humidity_percent: int | None = None
    thermal_feeling: str = "comfortable"  # freezing, cold, comfortable, warm, hot
    is_day: bool = True
    description: str
    pet_reaction: str
    source: str = "open-meteo"


class FestivalInfo(BaseModel):
    theme: FestivalTheme
    name: str | None = None
    greeting: str | None = None
    suggested_spell: str | None = None
    accent_colors: list[str] = Field(default_factory=list)


class ContextSummary(BaseModel):
    time_of_day: str  # morning, afternoon, evening, night
    local_hour: int
    weather: WeatherInfo
    festival: FestivalInfo


class ChatMessage(BaseModel):
    role: str  # user | assistant
    text: str


class AgentToolCall(BaseModel):
    tool: AllowedAgentTool
    args: dict[str, Any] = Field(default_factory=dict)
    requires_confirmation: bool = True


class AgentChatRequest(BaseModel):
    user_id: str = "local-user"
    message: str = Field(min_length=1, max_length=1000)
    history: list[ChatMessage] = Field(default_factory=list)
    user_heart_mood: str | None = Field(default=None, max_length=32)
    calendar_context: str | None = Field(default=None, max_length=240)
    latitude: float | None = None
    longitude: float | None = None
    local_hour: int | None = Field(default=None, ge=0, le=23)


class AgentChatResponse(BaseModel):
    reply_text: str
    emotion: SlyroEmotion
    spell_effect: str | None = None
    tool_calls: list[AgentToolCall] = Field(default_factory=list)
    mode: str = "gemini"  # gemini | fallback
    proposed_memory: MemoryItem | None = None


class ToolConfirmRequest(BaseModel):
    user_id: str = "local-user"
    tool: AllowedAgentTool
    args: dict[str, Any] = Field(default_factory=dict)
    approved: bool = True


class ToolConfirmResponse(BaseModel):
    executed: bool
    tool: AllowedAgentTool
    message: str
    data: dict[str, Any] = Field(default_factory=dict)
