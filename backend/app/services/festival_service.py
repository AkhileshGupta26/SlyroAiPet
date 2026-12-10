"""Real-world time, birthday, and festival awareness service."""

from datetime import date, datetime

from app.models.schemas import FestivalInfo, FestivalTheme

# Approximate/official lunar festival dates (month, day) for Holi & Diwali
HOLI_DATES: dict[int, tuple[int, int]] = {
    2025: (3, 14),
    2026: (3, 4),
    2027: (3, 22),
    2028: (3, 11),
}

DIWALI_DATES: dict[int, tuple[int, int]] = {
    2025: (10, 20),
    2026: (11, 8),
    2027: (10, 29),
    2028: (10, 17),
}


def get_time_of_day(hour: int) -> str:
    """Map 24-hour clock hour into morning, afternoon, evening, or night."""
    if 5 <= hour < 12:
        return "morning"
    if 12 <= hour < 17:
        return "afternoon"
    if 17 <= hour < 21:
        return "evening"
    return "night"


def _is_birthday(today: date, birthday_iso: str | None) -> bool:
    if not birthday_iso:
        return False
    try:
        parsed = date.fromisoformat(birthday_iso)
    except ValueError:
        return False
    return (parsed.month, parsed.day) == (today.month, today.day)


def detect_festival(
    today: date | None = None,
    birthday_iso: str | None = None,
    override: FestivalTheme | None = None,
) -> FestivalInfo:
    """Detect active festival or special occasion (Holi, Diwali, Birthday)."""
    target_date = today or datetime.now().date()

    if override and override != FestivalTheme.NONE:
        return _build_festival_info(override)

    if _is_birthday(target_date, birthday_iso):
        return _build_festival_info(FestivalTheme.BIRTHDAY)

    year_month_day = (target_date.month, target_date.day)
    if HOLI_DATES.get(target_date.year) == year_month_day:
        return _build_festival_info(FestivalTheme.HOLI)

    if DIWALI_DATES.get(target_date.year) == year_month_day:
        return _build_festival_info(FestivalTheme.DIWALI)

    if year_month_day in {(12, 24), (12, 25)}:
        return _build_festival_info(FestivalTheme.CHRISTMAS)

    if year_month_day == (1, 1):
        return _build_festival_info(FestivalTheme.NEW_YEAR)

    return FestivalInfo(theme=FestivalTheme.NONE)


def _build_festival_info(theme: FestivalTheme) -> FestivalInfo:
    if theme == FestivalTheme.HOLI:
        return FestivalInfo(
            theme=FestivalTheme.HOLI,
            name="Holi — Festival of Colors",
            greeting="Happy Holi! Ready for a rainbow color-splash spell?",
            suggested_spell="holi_color_splash",
            accent_colors=["#EC4899", "#FACC15", "#22D3EE", "#A855F7"],
        )
    if theme == FestivalTheme.DIWALI:
        return FestivalInfo(
            theme=FestivalTheme.DIWALI,
            name="Deepawali — Festival of Lights",
            greeting="Happy Deepawali! Let's light up our island with diyas and sparkles!",
            suggested_spell="diwali_diya_fireworks",
            accent_colors=["#F59E0B", "#FDE047", "#FB7185", "#7C3AED"],
        )
    if theme == FestivalTheme.BIRTHDAY:
        return FestivalInfo(
            theme=FestivalTheme.BIRTHDAY,
            name="Special Birthday Celebration",
            greeting="Happy Birthday! I summoned confetti and a magic wish just for you!",
            suggested_spell="birthday_confetti_burst",
            accent_colors=["#38BDF8", "#F472B6", "#FACC15", "#A78BFA"],
        )
    if theme == FestivalTheme.CHRISTMAS:
        return FestivalInfo(
            theme=FestivalTheme.CHRISTMAS,
            name="Winter Holiday & Christmas",
            greeting="Merry Christmas! Let's light up the sky with cozy snow sparkles!",
            suggested_spell="starlight_spark",
            accent_colors=["#EF4444", "#22C55E", "#FACC15", "#38BDF8"],
        )
    if theme == FestivalTheme.NEW_YEAR:
        return FestivalInfo(
            theme=FestivalTheme.NEW_YEAR,
            name="New Year Celebration",
            greeting="Happy New Year! Ready for fireworks and fresh adventures together?",
            suggested_spell="birthday_confetti_burst",
            accent_colors=["#FACC15", "#38BDF8", "#EC4899", "#A855F7"],
        )
    return FestivalInfo(theme=FestivalTheme.NONE)
