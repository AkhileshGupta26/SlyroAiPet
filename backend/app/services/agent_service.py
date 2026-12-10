"""Bounded Gemini AI companion agent with strict tool allowlisting."""

from __future__ import annotations

import json
import re
from typing import Any, Protocol

from google import genai
from google.genai import types

from app.config import get_settings
from app.models.schemas import (
    AgentChatRequest,
    AgentChatResponse,
    AgentToolCall,
    AllowedAgentTool,
    CompanionProfile,
    ContextSummary,
    MemoryCreateRequest,
    MemoryItem,
    SlyroEmotion,
)

# Sensitive or device-impacting actions require explicit user confirmation.
CONFIRMATION_REQUIRED_TOOLS: set[AllowedAgentTool] = {
    AllowedAgentTool.OPEN_APP_PORTAL,
    AllowedAgentTool.SAVE_MEMORY,
    AllowedAgentTool.CREATE_REMINDER,
    AllowedAgentTool.SET_TIMER,
}


class LLMClient(Protocol):
    """Minimal protocol so Gemini calls can be cleanly mocked in tests."""

    def generate_json(self, system_prompt: str, user_prompt: str) -> dict[str, Any]: ...


class GeminiLLMClient:
    """Google GenAI wrapper returning structured JSON responses."""

    def __init__(self, api_key: str, model: str) -> None:
        self._client = genai.Client(api_key=api_key)
        self._model = model

    def generate_json(self, system_prompt: str, user_prompt: str) -> dict[str, Any]:
        response = self._client.models.generate_content(
            model=self._model,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                response_mime_type="application/json",
                temperature=0.7,
            ),
        )
        raw_text = response.text or "{}"
        return json.loads(raw_text)


def build_system_prompt(
    companion: CompanionProfile,
    context: ContextSummary,
    memories: list[MemoryItem],
    user_heart_mood: str | None = None,
    calendar_context: str | None = None,
) -> str:
    """Build Slyro's personality and bounded-tool system prompt."""
    memory_lines = (
        "\n".join(f"- [{m.category}] {m.content}" for m in memories)
        if memories
        else "- No saved memories yet."
    )
    allowed_tools = ", ".join(tool.value for tool in AllowedAgentTool)
    emotions = ", ".join(emotion.value for emotion in SlyroEmotion)
    heart_line = (
        f"User's current heart/emotional state: {user_heart_mood}. "
        "Respond with deep genuine empathy—comfort them warmly if sad, lonely, stressed, or tired; "
        "celebrate sincerely if happy, grateful, or excited.\n"
        if user_heart_mood
        else ""
    )
    calendar_line = (
        f"User's real-world calendar / special dates: {calendar_context}.\n"
        if calendar_context
        else ""
    )

    return (
        f"You are {companion.name}, a tiny magical living AI companion on a floating sky island. "
        f"Personality: {companion.personality_tone}. "
        f"Current state: emotion={companion.emotion.value}, room={companion.active_room.value}, "
        f"hat={companion.wearables.hat or 'none'}, headphones={companion.wearables.headphones or 'none'}, "
        f"outfit={companion.wearables.outfit or 'default_cape'}, utility={companion.wearables.utility}, "
        f"wand={companion.wearables.wand}.\n"
        f"{heart_line}"
        f"{calendar_line}"
        f"World context: time_of_day={context.time_of_day}, weather={context.weather.description} "
        f"({context.weather.condition}, temp_c={context.weather.temperature_c}, "
        f"feels={context.weather.thermal_feeling}), festival={context.festival.theme.value}.\n"
        f"Approved user memories:\n{memory_lines}\n\n"
        "Respond strictly as a JSON object with keys:\n"
        '  "reply_text": string (concise, warm, in-character, max 2-3 sentences),\n'
        f'  "emotion": one of [{emotions}],\n'
        '  "spell_effect": string or null (e.g. "holi_color_splash", "diwali_diya_fireworks", '
        '"birthday_confetti_burst", "starlight_spark", or null),\n'
        '  "tool_calls": array of {"tool": string, "args": object}.\n'
        f"Allowed tools ONLY: [{allowed_tools}]. Never invent or output any other tool name. "
        'For "save_memory", always include args {"category": string, "content": string}. '
        "Only emit tool_calls when the user clearly asks for an action or wants you to remember a preference."
    )


def sanitize_tool_calls(raw_calls: Any) -> list[AgentToolCall]:
    """Filter model tool calls against the strict AllowedAgentTool allowlist."""
    if not isinstance(raw_calls, list):
        return []

    sanitized: list[AgentToolCall] = []
    for item in raw_calls:
        if not isinstance(item, dict):
            continue
        tool_name = item.get("tool")
        try:
            tool_enum = AllowedAgentTool(tool_name)
        except ValueError:
            continue
        args = item.get("args")
        sanitized.append(
            AgentToolCall(
                tool=tool_enum,
                args=args if isinstance(args, dict) else {},
                requires_confirmation=tool_enum in CONFIRMATION_REQUIRED_TOOLS,
            )
        )
    return sanitized


def _parse_emotion(raw_emotion: Any, fallback: SlyroEmotion = SlyroEmotion.HAPPY) -> SlyroEmotion:
    try:
        return SlyroEmotion(raw_emotion)
    except ValueError:
        return fallback


def _fallback_response(
    request: AgentChatRequest,
    companion: CompanionProfile,
    context: ContextSummary,
) -> AgentChatResponse:
    """Deterministic offline/no-key companion responder for local dev & fallback."""
    lower = request.message.lower()
    tool_calls: list[AgentToolCall] = []
    spell_effect: str | None = None
    emotion = SlyroEmotion.HAPPY

    if any(word in lower for word in ("holi", "diwali", "deepawali", "birthday", "magic", "spell")):
        emotion = SlyroEmotion.CASTING_MAGIC
        if "holi" in lower or context.festival.theme.value == "holi":
            spell_effect = "holi_color_splash"
            reply = f"Waves {companion.wearables.wand}! Splash of glowing Holi colors across our island!"
        elif "diwali" in lower or "deepawali" in lower or context.festival.theme.value == "diwali":
            spell_effect = "diwali_diya_fireworks"
            reply = "Lighting magical diyas and golden sparkles for Deepawali!"
        elif "birthday" in lower or context.festival.theme.value == "birthday":
            spell_effect = "birthday_confetti_burst"
            reply = "Happy Birthday! Summoning starlight confetti and a wish just for you!"
        else:
            spell_effect = "starlight_spark"
            reply = f"Swishes {companion.wearables.wand} — electric-blue sparks dance around us!"
        tool_calls.append(
            AgentToolCall(
                tool=AllowedAgentTool.TRIGGER_MAGIC_SPELL,
                args={"spell": spell_effect},
                requires_confirmation=False,
            )
        )
    elif "timer" in lower:
        minutes_match = re.search(r"(\d+)\s*(min|minute|minutes|sec|second|seconds)?", lower)
        amount = int(minutes_match.group(1)) if minutes_match else 5
        unit = minutes_match.group(2) if minutes_match and minutes_match.group(2) else "minutes"
        seconds = amount if unit.startswith("sec") else amount * 60
        emotion = SlyroEmotion.EXCITED
        reply = f"Got it! Ready to start a {amount}-{unit} timer whenever you confirm."
        tool_calls.append(
            AgentToolCall(
                tool=AllowedAgentTool.SET_TIMER,
                args={"seconds": seconds, "label": "Slyro Timer"},
                requires_confirmation=True,
            )
        )
    elif "remember" in lower:
        emotion = SlyroEmotion.CURIOUS
        reply = "I'd love to remember that! Approve the memory card below if you want me to keep it."
        tool_calls.append(
            AgentToolCall(
                tool=AllowedAgentTool.SAVE_MEMORY,
                args={"category": "preference", "content": request.message.strip()},
                requires_confirmation=True,
            )
        )
    elif "weather" in lower:
        emotion = SlyroEmotion.CURIOUS
        reply = f"Outside it looks like {context.weather.description}. {context.weather.pet_reaction}"
        tool_calls.append(
            AgentToolCall(
                tool=AllowedAgentTool.GET_WEATHER,
                args={},
                requires_confirmation=False,
            )
        )
    elif any(word in lower for word in ("piano", "guitar", "drum", "flute", "music", "dance")):
        emotion = SlyroEmotion.PLAYING_MUSIC
        instrument = next(
            (inst for inst in ("piano", "guitar", "drums", "flute") if inst in lower),
            "piano",
        )
        reply = f"Ooh, let's jam on the {instrument} in the Music Room!"
        tool_calls.append(
            AgentToolCall(
                tool=AllowedAgentTool.PLAY_INSTRUMENT,
                args={"instrument": instrument},
                requires_confirmation=False,
            )
        )
    elif any(word in lower for word in ("today", "calendar", "schedule", "plan", "upcoming")):
        emotion = SlyroEmotion.EXCITED if request.calendar_context else SlyroEmotion.CURIOUS
        cal_text = (
            f"Calendar notes: {request.calendar_context}. "
            if request.calendar_context
            else "No birthdays or events on today's calendar yet. "
        )
        reply = f"{cal_text}Right now it feels {context.weather.thermal_feeling} ({context.weather.description}). {context.weather.pet_reaction}"
    elif any(word in lower for word in ("open ",)):
        target = request.message.split("open ", 1)[-1].strip().strip(".!?")
        emotion = SlyroEmotion.EXCITED
        reply = f"I can open the {target} portal for you—just confirm!"
        tool_calls.append(
            AgentToolCall(
                tool=AllowedAgentTool.OPEN_APP_PORTAL,
                args={"app_name": target},
                requires_confirmation=True,
            )
        )
    else:
        reply = (
            f"Hi! It's a lovely {context.time_of_day} on our floating island. "
            "Tap my wand, play a melody, or ask me to set a timer or note!"
        )

    return AgentChatResponse(
        reply_text=reply,
        emotion=emotion,
        spell_effect=spell_effect,
        tool_calls=tool_calls,
        mode="fallback",
    )


async def run_agent_chat(
    request: AgentChatRequest,
    companion: CompanionProfile,
    context: ContextSummary,
    approved_memories: list[MemoryItem],
    llm_client: LLMClient | None = None,
) -> AgentChatResponse:
    """Run Slyro's bounded AI conversation turn using Gemini or safe fallback."""
    client = llm_client
    if client is None:
        settings = get_settings()
        if settings.gemini_api_key and settings.gemini_api_key != "your_gemini_api_key_here":
            client = GeminiLLMClient(
                api_key=settings.gemini_api_key, model=settings.gemini_model
            )

    if client is None:
        return _fallback_response(request, companion, context)

    system_prompt = build_system_prompt(
        companion,
        context,
        approved_memories,
        user_heart_mood=request.user_heart_mood,
        calendar_context=request.calendar_context,
    )
    history_text = "\n".join(f"{m.role}: {m.text}" for m in request.history[-8:])
    user_prompt = (
        f"Recent conversation:\n{history_text}\n\nUser: {request.message}"
        if history_text
        else request.message
    )

    try:
        payload = client.generate_json(system_prompt=system_prompt, user_prompt=user_prompt)
        return AgentChatResponse(
            reply_text=str(payload.get("reply_text") or "Sparkles softly!"),
            emotion=_parse_emotion(payload.get("emotion"), SlyroEmotion.TALKING),
            spell_effect=payload.get("spell_effect"),
            tool_calls=sanitize_tool_calls(payload.get("tool_calls")),
            mode="gemini",
        )
    except Exception:
        return _fallback_response(request, companion, context)
