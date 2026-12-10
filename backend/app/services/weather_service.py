"""Weather service using Open-Meteo with in-memory TTL caching."""

import time
import httpx

from app.config import get_settings
from app.models.schemas import WeatherInfo

_WEATHER_CACHE: dict[str, tuple[float, WeatherInfo]] = {}

WMO_CODE_MAP: dict[int, tuple[str, str, str]] = {
    0: ("clear", "Clear sky", "Basking in the starlight breeze!"),
    1: ("clear", "Mainly clear", "Floating happily under bright skies."),
    2: ("cloudy", "Partly cloudy", "Watching soft clouds drift past the island."),
    3: ("cloudy", "Overcast", "Cozying up under a blanket of clouds."),
    45: ("fog", "Foggy", "Peeking curiously through the misty clouds."),
    48: ("fog", "Depositing rime fog", "Shivering softly in the cool mist."),
    51: ("rain", "Light drizzle", "Summoning a tiny magical umbrella."),
    53: ("rain", "Moderate drizzle", "Listening to gentle raindrops on the leaves."),
    61: ("rain", "Slight rain", "Splashing playfully near the garden puddles."),
    63: ("rain", "Moderate rain", "Dancing inside while the rain taps the roof."),
    65: ("rain", "Heavy rain", "Keeping cozy indoors with a warm glow."),
    71: ("snow", "Slight snow", "Catching tiny glowing snowflakes on my wand!"),
    73: ("snow", "Moderate snow", "Playing in sparkling frost!"),
    95: ("storm", "Thunderstorm", "Sparking electric-blue energy with the thunder!"),
}


def classify_thermal_feeling(temp_c: float | None, condition: str = "clear") -> str:
    """Classify apparent temperature into a pet thermal comfort tier."""
    if condition == "snow" and (temp_c is None or temp_c <= 8.0):
        return "freezing"
    if temp_c is None:
        return "comfortable"
    if temp_c < 8.0:
        return "freezing"
    if temp_c < 16.0:
        return "cold"
    if temp_c <= 27.0:
        return "comfortable"
    if temp_c < 33.0:
        return "warm"
    return "hot"


def map_wmo_weather(
    code: int,
    temperature_c: float | None,
    is_day: bool,
    apparent_temperature_c: float | None = None,
    wind_speed_kmh: float | None = None,
    humidity_percent: int | None = None,
) -> WeatherInfo:
    """Convert an Open-Meteo WMO code and thermal metrics into Slyro weather metadata."""
    condition, description, reaction = WMO_CODE_MAP.get(
        code, ("cloudy", "Changing skies", "Sensing shifting winds around the island.")
    )
    effective_temp = apparent_temperature_c if apparent_temperature_c is not None else temperature_c
    thermal_feeling = classify_thermal_feeling(effective_temp, condition)

    if condition in {"rain", "storm"}:
        reaction = "Summoned my glowing Nebula Umbrella and raincoat to stay dry!"
    elif thermal_feeling == "freezing":
        reaction = "Brrr, it's freezing! Bundling up in my beanie and cozy thermal scarf."
    elif thermal_feeling == "cold":
        reaction = "Feeling a cool chill — putting on my cozy scarf & beanie!"
    elif thermal_feeling == "hot":
        reaction = "Whew, it's super warm out! Wearing my solar shades and sun hat."

    return WeatherInfo(
        condition=condition,
        temperature_c=temperature_c,
        apparent_temperature_c=apparent_temperature_c,
        wind_speed_kmh=wind_speed_kmh,
        humidity_percent=humidity_percent,
        thermal_feeling=thermal_feeling,
        is_day=is_day,
        description=description,
        pet_reaction=reaction,
        source="open-meteo",
    )


def clear_weather_cache() -> None:
    """Reset the weather cache (useful for tests)."""
    _WEATHER_CACHE.clear()


async def fetch_weather(
    latitude: float | None,
    longitude: float | None,
    client: httpx.AsyncClient | None = None,
) -> WeatherInfo:
    """Fetch cached weather for coordinates, or return a safe offline fallback."""
    if latitude is None or longitude is None:
        return WeatherInfo(
            condition="clear",
            temperature_c=None,
            apparent_temperature_c=None,
            wind_speed_kmh=None,
            humidity_percent=None,
            thermal_feeling="comfortable",
            is_day=True,
            description="Location not shared — using island default sky",
            pet_reaction="Floating peacefully on my sky island.",
            source="default",
        )

    cache_key = f"{round(latitude, 2)}:{round(longitude, 2)}"
    ttl = get_settings().weather_cache_ttl_seconds
    now = time.monotonic()

    cached = _WEATHER_CACHE.get(cache_key)
    if cached and (now - cached[0]) < ttl:
        return cached[1]

    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={latitude}&longitude={longitude}"
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,is_day,weather_code"
    )

    try:
        if client is not None:
            resp = await client.get(url, timeout=5.0)
        else:
            async with httpx.AsyncClient() as async_client:
                resp = await async_client.get(url, timeout=5.0)
        resp.raise_for_status()
        current = resp.json().get("current", {})
        raw_humidity = current.get("relative_humidity_2m")
        info = map_wmo_weather(
            code=int(current.get("weather_code", 0)),
            temperature_c=current.get("temperature_2m"),
            is_day=bool(current.get("is_day", 1)),
            apparent_temperature_c=current.get("apparent_temperature"),
            wind_speed_kmh=current.get("wind_speed_10m"),
            humidity_percent=int(raw_humidity) if raw_humidity is not None else None,
        )
        _WEATHER_CACHE[cache_key] = (now, info)
        return info
    except Exception:
        return WeatherInfo(
            condition="clear",
            temperature_c=None,
            apparent_temperature_c=None,
            wind_speed_kmh=None,
            humidity_percent=None,
            thermal_feeling="comfortable",
            is_day=True,
            description="Weather temporarily unavailable",
            pet_reaction="Keeping the island cozy while the skies refresh.",
            source="fallback",
        )
