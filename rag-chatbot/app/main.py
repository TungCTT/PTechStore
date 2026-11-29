from contextlib import asynccontextmanager
import logging
import time
from typing import Any, Dict
import uuid

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.agent.local_intent_router import local_intent_router
from app.api import chat_router, ingest_router
from app.clients.gemini_client import gemini_client
from app.clients.pgvector_client import pgvector_store
from app.clients.redis_client import redis_store
from app.config import get_settings
from app.ingestion import ensure_initial_sync
from app.logging_config import request_id_ctx, setup_logging

setup_logging()
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting PTechStore RAG Chatbot Service (v1 - Product Recommendation with pgvector)...")
    local_ready = local_intent_router.load()
    logger.info(
        "Local DL Intent Router (%s): %s",
        settings.LOCAL_INTENT_MODEL_TYPE,
        "READY" if local_ready else "INACTIVE (LLM fallback enabled)",
    )
    try:
        prod_count = await ensure_initial_sync()
        logger.info("Initial product sync completed: %d products indexed.", prod_count)
    except Exception as exc:
        logger.warning("Startup product sync encountered an issue: %s", exc)
    yield
    logger.info("Shutting down PTechStore RAG Chatbot Service...")
    await redis_store.close()


settings = get_settings()

app = FastAPI(
    title="PTechStore RAG Chatbot Service (MVP v1)",
    description="Service RAG Chatbot gợi ý & tư vấn sản phẩm Laptop và Linh kiện PC sử dụng Google Gemini & PostgreSQL pgvector.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_logging_middleware(request: Request, call_next):
    req_id = (request.headers.get("X-Request-ID") or "").strip() or uuid.uuid4().hex[:8]
    token = request_id_ctx.set(req_id)
    t0 = time.perf_counter()
    try:
        response = await call_next(request)
        duration_ms = (time.perf_counter() - t0) * 1000.0
        logger.info(
            "HTTP %s %s -> %d (%.1fms)",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )
        response.headers["X-Request-ID"] = req_id
        return response
    except Exception:
        duration_ms = (time.perf_counter() - t0) * 1000.0
        logger.exception(
            "HTTP %s %s -> UNHANDLED_ERROR (%.1fms)",
            request.method,
            request.url.path,
            duration_ms,
        )
        raise
    finally:
        request_id_ctx.reset(token)


app.include_router(chat_router)
app.include_router(ingest_router)


@app.get("/health", tags=["System"])
async def health_check() -> Dict[str, Any]:
    indexed_count = await pgvector_store.count_indexed_products()
    return {
        "status": "UP",
        "service": "ptech-rag-chatbot-v1",
        "gemini_configured": gemini_client.is_configured,
        "router_model": settings.GEMINI_ROUTER_MODEL,
        "generator_model": settings.GEMINI_GENERATOR_MODEL,
        "embedding_model": settings.GEMINI_EMBEDDING_MODEL,
        "pgvector_connected": bool(pgvector_store._pg_ready),
        "indexed_products": indexed_count,
        "local_intent_router_ready": local_intent_router.is_ready,
        "local_intent_model_type": settings.LOCAL_INTENT_MODEL_TYPE,
    }
