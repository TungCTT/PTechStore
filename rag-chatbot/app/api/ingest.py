from typing import Any, Dict, Optional
from fastapi import APIRouter, Header

from app.clients.es_client import es_client
from app.ingestion.policy_sync import sync_policies
from app.ingestion.product_sync import sync_products_from_backend
from app.schemas.chat_schema import SyncResponse

router = APIRouter(prefix="/api/v1/ingest", tags=["Data Ingestion & Sync"])


@router.post("/sync", response_model=SyncResponse)
async def trigger_sync(
    authorization: Optional[str] = Header(default=None),
) -> SyncResponse:
    """
    Đồng bộ dữ liệu sản phẩm từ Spring Boot (`GET /ptech/products`) và tài liệu Chính sách
    vào Elasticsearch Hybrid Store.
    """
    products_count = await sync_products_from_backend(access_token=authorization)
    policies_count = await sync_policies()
    es_up = await es_client.is_available()
    return SyncResponse(
        status="success",
        products_indexed=products_count,
        policies_indexed=policies_count,
        es_available=es_up,
        details="Indexed into Elasticsearch + Memory Store" if es_up else "Indexed into In-Memory Hybrid Store (ES offline)",
    )


@router.get("/catalog")
async def get_indexed_catalog() -> Dict[str, Any]:
    """
    Kiểm tra nhanh danh sách sản phẩm và chính sách đã được nạp vào Hybrid Store.
    """
    return {
        "es_available": await es_client.is_available(),
        "total_products": len(es_client._memory_products),
        "products": [
            {
                "product_id": doc["product_id"],
                "name": doc["name"],
                "brand": doc["brand"],
                "category": doc["category"],
                "min_price": doc["min_price"],
                "in_stock": doc["in_stock"],
            }
            for doc in es_client._memory_products.values()
        ],
        "total_policy_chunks": len(es_client._memory_policies),
    }
