from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Gemini LLM & Embedding settings
    GEMINI_API_KEY: str = ""
    GEMINI_ROUTER_MODEL: str = "gemini-2.5-flash"
    GEMINI_GENERATOR_MODEL: str = "gemini-2.5-flash"
    GEMINI_EMBEDDING_MODEL: str = "gemini-embedding-001"
    EMBEDDING_DIMENSION: int = 768
    GEMINI_THINKING_BUDGET: int = 0  # 0 tat thinking mode giam latency; -1 de dynamic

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

    # Local DL Intent Router (OOD Rejection -> LLM Fallback)
    LOCAL_INTENT_ROUTER_ENABLED: bool = True
    LOCAL_INTENT_MODEL_TYPE: str = "phobert"  # "textcnn" | "bilstm" | "phobert"
    LOCAL_INTENT_MODEL_DIR: str = "artifacts/intent_router"
    LOCAL_INTENT_MAX_WORDS: int = 18
    LOCAL_INTENT_MAX_CHARS: int = 110
    LOCAL_INTENT_SHORT_CHITCHAT_MAX_WORDS: int = 7
    LOCAL_INTENT_CONFIDENCE_THRESHOLD: float = 0.80
    LOCAL_INTENT_SECOND_CLASS_MAX: float = 0.40
    LOCAL_INTENT_MAX_OOV_RATIO: float = 0.35
    LOCAL_INTENT_USE_CENTROID_OOD: bool = True

    # Logging & Observability
    LOG_LEVEL: str = "INFO"
    LOG_DIR: str = "logs"
    LOG_TO_FILE: bool = True
    LOG_MAX_BYTES: int = 5 * 1024 * 1024
    LOG_BACKUP_COUNT: int = 5
    ROUTING_EVENT_LOG_ENABLED: bool = True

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
