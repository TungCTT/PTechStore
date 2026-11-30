from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Gemini LLM & Embedding settings
    GEMINI_API_KEY: str = ""
    GEMINI_ROUTER_MODEL: str = "gemini-3.5-flash-lite"
    GEMINI_GENERATOR_MODEL: str = "gemini-3.5-flash-lite"
    GEMINI_EMBEDDING_MODEL: str = "gemini-embedding-001"
    EMBEDDING_DIMENSION: int = 768

    # Spring Boot Backend
    SPRING_BOOT_BASE_URL: str = "http://localhost:8080/ptech"
    SPRING_BOOT_TIMEOUT: float = 15.0

    # PostgreSQL + pgvector
    POSTGRES_DSN: str = "postgresql://postgres:postgres@localhost:5432/ptech"
    PG_PRODUCT_TABLE: str = "rag_product_embeddings"

    # Redis Conversation Memory
    REDIS_URL: str = "redis://localhost:6379/0"
    SESSION_TTL_SECONDS: int = 86400
    MAX_HISTORY_MESSAGES: int = 12

    # FastAPI App
    APP_HOST: str = "0.0.0.0"
    APP_PORT: int = 8000
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3002",
        "http://localhost:5173",
        "http://localhost:8080",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
