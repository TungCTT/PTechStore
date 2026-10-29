from contextlib import asynccontextmanager
import logging
from typing import Any, Dict

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import chat_router, ingest_router
from app.clients.es_client import es_client
from app.clients.gemini_client import gemini_client
from app.clients.redis_client import redis_store
from app.config import get_settings
from app.ingestion import sync_policies, sync_products_from_backend

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting PTechStore RAG Chatbot Service...")
    try:
        prod_count = await sync_products_from_backend()
        pol_count = await sync_policies()
        logger.info("Initial data sync completed: %d products, %d policy sections.", prod_count, pol_count)
    except Exception as exc:
        logger.warning("Startup data sync encountered an issue: %s", exc)
    yield
    logger.info("Shutting down PTechStore RAG Chatbot Service...")
    await es_client.close()
    await redis_store.close()


settings = get_settings()

app = FastAPI(
    title="PTechStore RAG Chatbot Service",
    description="Service RAG Chatbot tư vấn Laptop & Linh kiện PC, so sánh sản phẩm, tra cứu và đổi trả đơn hàng tích hợp Spring Boot.",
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

app.include_router(chat_router)
app.include_router(ingest_router)


@app.get("/health", tags=["System"])
async def health_check() -> Dict[str, Any]:
    return {
        "status": "UP",
        "service": "ptech-rag-chatbot",
        "gemini_configured": gemini_client.is_configured,
        "router_model": settings.GEMINI_ROUTER_MODEL,
        "generator_model": settings.GEMINI_GENERATOR_MODEL,
        "embedding_model": settings.GEMINI_EMBEDDING_MODEL,
        "elasticsearch_connected": await es_client.is_available(),
        "indexed_products": len(es_client._memory_products),
        "indexed_policies": len(es_client._memory_policies),
    }
