from fastapi.testclient import TestClient

from app.db.repository import InMemorySlyroRepository
from app.main import create_app


def _make_client() -> TestClient:
    return TestClient(create_app(repo_override=InMemorySlyroRepository()))


def test_companion_profile_and_wearables() -> None:
    with _make_client() as client:
        res = client.get("/api/companion/u1")
        assert res.status_code == 200
        data = res.json()
        assert data["name"] == "Slyro"
        assert data["wearables"]["wand"] == "starlight_wand"

        patch = client.patch(
            "/api/companion/u1",
            json={
                "name": "NovaSlyro",
                "emotion": "angry",
                "wearables": {
                    "hat": "wizard_hat",
                    "headphones": "neon_phones",
                    "wand": "crystal_wand",
                    "outfit": "starlight_cloak",
                    "utility": "umbrella",
                },
                "active_festival": "diwali",
            },
        )
        assert patch.status_code == 200
        updated = patch.json()
        assert updated["name"] == "NovaSlyro"
        assert updated["emotion"] == "angry"
        assert updated["wearables"]["hat"] == "wizard_hat"
        assert updated["wearables"]["headphones"] == "neon_phones"
        assert updated["wearables"]["utility"] == "umbrella"
        assert updated["active_festival"] == "diwali"


def test_world_decorations_and_app_portals() -> None:
    with _make_client() as client:
        world_res = client.get("/api/world/u1")
        assert world_res.status_code == 200
        assert "music_room" in world_res.json()["unlocked_rooms"]

        put_res = client.put(
            "/api/world/u1",
            json={
                "decorations": [
                    {
                        "id": "d1",
                        "item_type": "piano",
                        "label": "Mini Grand Piano",
                        "room": "music_room",
                        "x": 0.4,
                        "y": 0.6,
                    }
                ],
                "portals": [
                    {
                        "id": "p1",
                        "package_name": "com.spotify.music",
                        "label": "Spotify",
                        "room": "music_room",
                        "x": 0.75,
                        "y": 0.35,
                        "portal_color": "#22C55E",
                    }
                ],
            },
        )
        assert put_res.status_code == 200
        updated = put_res.json()
        assert len(updated["decorations"]) == 1
        assert updated["portals"][0]["package_name"] == "com.spotify.music"
