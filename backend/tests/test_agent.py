from typing import Any
from fastapi.testclient import TestClient

from app.db.repository import InMemorySlyroRepository
from app.main import create_app


class FakeGeminiClient:
    """Stub LLM client returning raw structured JSON with an unapproved tool attempt."""

    def __init__(self, payload: dict[str, Any]) -> None:
        self.payload = payload
        self.last_system_prompt = ""

    def generate_json(self, system_prompt: str, user_prompt: str) -> dict[str, Any]:
        self.last_system_prompt = system_prompt
        return self.payload


def test_agent_allowlist_drops_arbitrary_tools_and_enforces_confirmation() -> None:
    app = create_app(repo_override=InMemorySlyroRepository())
    fake_llm = FakeGeminiClient(
        {
            "reply_text": "Opening Spotify for you once you confirm!",
            "emotion": "excited",
            "spell_effect": "starlight_spark",
            "tool_calls": [
                {"tool": "execute_shell", "args": {"cmd": "rm -rf /"}},
                {"tool": "open_app_portal", "args": {"package_name": "com.spotify.music"}},
                {"tool": "save_memory", "args": {"category": "music", "content": "Likes jazz"}},
            ],
        }
    )
    app.state.llm_client = fake_llm

    with TestClient(app) as client:
        res = client.post(
            "/api/agent/chat",
            json={
                "user_id": "u1",
                "message": "Open Spotify and remember I like jazz",
                "user_heart_mood": "stressed",
                "calendar_context": "Aarav Birthday Party in 1 day(s)",
                "local_hour": 19,
            },
        )
        assert res.status_code == 200
        assert "stressed" in fake_llm.last_system_prompt
        assert "Aarav Birthday Party" in fake_llm.last_system_prompt
        body = res.json()
        assert body["mode"] == "gemini"
        assert body["emotion"] == "excited"
        tools = [call["tool"] for call in body["tool_calls"]]
        assert "execute_shell" not in tools
        assert tools == ["open_app_portal", "save_memory"]
        assert all(call["requires_confirmation"] is True for call in body["tool_calls"])
        assert body["proposed_memory"]["status"] == "pending"

        # Confirm saving the proposed memory
        confirm = client.post(
            "/api/agent/confirm-tool",
            json={
                "user_id": "u1",
                "tool": "save_memory",
                "args": {"memory_id": body["proposed_memory"]["id"]},
                "approved": True,
            },
        )
        assert confirm.status_code == 200
        assert confirm.json()["executed"] is True
        approved = client.get("/api/memories/u1?status=approved").json()
        assert len(approved) == 1
        assert approved[0]["content"] == "Likes jazz"


def test_agent_fallback_mode_festival_and_notes() -> None:
    app = create_app(repo_override=InMemorySlyroRepository())
    with TestClient(app) as client:
        holi = client.post(
            "/api/agent/chat",
            json={"user_id": "u1", "message": "Cast a Holi magic spell!", "local_hour": 10},
        )
        assert holi.status_code == 200
        assert holi.json()["mode"] == "fallback"
        assert holi.json()["spell_effect"] == "holi_color_splash"

        note_res = client.post(
            "/api/agent/confirm-tool",
            json={
                "user_id": "u1",
                "tool": "create_note",
                "args": {"title": "Groceries", "content": "Mangoes and gulal"},
                "approved": True,
            },
        )
        assert note_res.status_code == 200
        notes = client.get("/api/agent/notes/u1").json()
        assert len(notes) == 1
        assert notes[0]["title"] == "Groceries"
