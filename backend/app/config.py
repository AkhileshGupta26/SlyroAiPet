from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    app_name: str = "SLYRO Backend"
    app_env: str = "development"
    host: str = "0.0.0.0"
    port: int = 8000

    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_db_name: str = "slyro"
    storage_backend: str = "auto"  # auto | mongo | memory

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"

    weather_cache_ttl_seconds: int = 1800
    cors_origins: str = "*"
    spotify_client_id: str = ""
    spotify_client_secret: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
