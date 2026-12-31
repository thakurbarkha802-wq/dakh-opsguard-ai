from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "DAKH OpsGuard AI"
    app_env: str = "development"
    api_prefix: str = "/api"
    database_url: str = "sqlite:///./opsguard_demo.db"
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    gemini_api_key: str | None = None
    gemini_model: str = "gemini-2.5-flash"
    max_upload_bytes: int = 5 * 1024 * 1024  # 5 MB
    rag_min_relevance_threshold: float = 0.20

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
