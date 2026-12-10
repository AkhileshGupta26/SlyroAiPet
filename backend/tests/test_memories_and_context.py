from datetime import date
import httpx
import pytest
from fastapi.testclient import TestClient

from app.db.repository import InMemorySlyroRepository
from app.main import create_app
from app.models.schemas import FestivalTheme
from app.services.festival_service import detect_festival, get_time_of_day
from app.services.weather_service import classify_thermal_feeling, clear_weather_cache, fetch_weather


def test_user_controlled_memory_lifecycle() -> None:
    app = create_app(repo_override=InMemorySlyroRepository())
    with TestClient(app) as client:
        # Propose pending memory
        created = client.post(
            "/api/memories/u1",
            json={"category": "music", "content": "Loves lo-fi synthwave", "approved": False},
        )
        assert created.status_code == 201
        mem = created.json()
        assert mem["status"] == "pending"

        # Approved filter should exclude pending memory
        approved_list = client.get("/api/memories/u1?status=approved").json()
        assert approved_list == []

        # User approves and edits memory
        patched = client.patch(
            f"/api/memories/u1/{mem['id']}",
            json={"status": "approved", "content": "Loves lo-fi synthwave at night"},
        )
        assert patched.status_code == 200
        assert patched.json()["status"] == "approved"

        approved_list = client.get("/api/memories/u1?status=approved").json()
        assert len(approved_list) == 1

        # User deletes memory
        deleted = client.delete(f"/api/memories/u1/{mem['id']}")
        assert deleted.status_code == 200
        assert client.get("/api/memories/u1").json() == []


def test_festival_detection_holi_diwali_birthday() -> None:
    holi = detect_festival(today=date(2026, 3, 4))
    assert holi.theme == FestivalTheme.HOLI
    assert holi.suggested_spell == "holi_color_splash"

    diwali = detect_festival(today=date(2026, 11, 8))
    assert diwali.theme == FestivalTheme.DIWALI
    assert diwali.suggested_spell == "diwali_diya_fireworks"

    birthday = detect_festival(today=date(2026, 7, 15), birthday_iso="2001-07-15")
    assert birthday.theme == FestivalTheme.BIRTHDAY
    assert birthday.suggested_spell == "birthday_confetti_burst"

    christmas = detect_festival(today=date(2026, 12, 25))
    assert christmas.theme == FestivalTheme.CHRISTMAS

    assert classify_thermal_feeling(3.0, "snow") == "freezing"
    assert classify_thermal_feeling(12.0, "cloudy") == "cold"
    assert classify_thermal_feeling(36.0, "clear") == "hot"

    assert get_time_of_day(8) == "morning"
    assert get_time_of_day(22) == "night"


@pytest.mark.anyio
async def test_weather_fetch_and_cache() -> None:
    clear_weather_cache()
    calls = 0

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal calls
        calls += 1
        return httpx.Response(
            200,
            json={
                "current": {
                    "temperature_2m": 24.5,
                    "is_day": 1,
                    "weather_code": 61,
                }
            },
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as mock_client:
        first = await fetch_weather(28.61, 77.2, client=mock_client)
        second = await fetch_weather(28.61, 77.2, client=mock_client)

    assert first.condition == "rain"
    assert first.temperature_c == 24.5
    assert second.condition == "rain"
    assert calls == 1  # Served from TTL cache on second call
