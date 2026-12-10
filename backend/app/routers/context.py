"""Real-world environmental context endpoint (time, weather, festivals)."""

from datetime import datetime
from fastapi import APIRouter, Depends, Query

from app.db.repository import SlyroRepository
from app.deps import get_repo
from app.models.schemas import ContextSummary
from app.services.festival_service import detect_festival, get_time_of_day
from app.services.weather_service import fetch_weather

router = APIRouter(prefix="/api/context", tags=["context"])


@router.get("/{user_id}", response_model=ContextSummary)
async def get_context(
    user_id: str,
    latitude: float | None = Query(default=None),
    longitude: float | None = Query(default=None),
    local_hour: int | None = Query(default=None, ge=0, le=23),
    repo: SlyroRepository = Depends(get_repo),
) -> ContextSummary:
    """Return time of day, weather, and active festival/birthday context."""
    companion = await repo.get_companion(user_id)
    hour = local_hour if local_hour is not None else datetime.now().hour
    weather = await fetch_weather(latitude=latitude, longitude=longitude)
    festival = detect_festival(
        birthday_iso=companion.birthday_iso,
        override=companion.active_festival,
    )
    return ContextSummary(
        time_of_day=get_time_of_day(hour),
        local_hour=hour,
        weather=weather,
        festival=festival,
    )
