from typing import Any, Dict, Optional
from fastapi import APIRouter, Header

from app.clients.pgvector_client import pgvector_store
from app.ingestion.product_sync import sync_products_from_backend
from app.schemas.chat_schema import SyncResponse

router = APIRouter(prefix="/api/v1/ingest", tags=["Data Ingestion & Sync"])


@router.post("/sync", response_model=SyncResponse)
async def trigger_sync(
    authorization: Optional[str] = Header(default=None),
) -> SyncResponse:
    """
    Đồng bộ dữ liệu sản phẩm từ Spring Boot (`GET /ptech/products`) vào bảng `rag_product_embeddings` trên PostgreSQL (pgvector).
    """
    products_count = await sync_products_from_backend(access_token=authorization)
    pg_up = bool(pgvector_store._pg_ready)
    return SyncResponse(
        status="success",
        products_indexed=products_count,
        pgvector_available=pg_up,
        details="Indexed into PostgreSQL pgvector table" if pg_up else "Indexed into In-Memory Vector Store (PostgreSQL offline)",
    )


@router.get("/catalog")
async def get_indexed_catalog() -> Dict[str, Any]:
    """
    Kiểm tra nhanh danh sách sản phẩm đã được nạp vào Vector Store.
    """
    return {
        "pgvector_available": bool(pgvector_store._pg_ready),
        "total_products": len(pgvector_store._memory_products),
        "products": [
            {
                "product_id": doc["product_id"],
                "name": doc["name"],
                "brand": doc["brand"],
                "category": doc["category"],
                "min_price": doc["min_price"],
                "in_stock": doc["in_stock"],
            }
            for doc in pgvector_store._memory_products.values()
        ],
    }
