from typing import Any, Dict, Optional
from fastapi import APIRouter, Header, HTTPException

from app.clients.pgvector_client import pgvector_store
from app.ingestion.product_sync import (
    delete_selected_vectors,
    get_vector_sync_overview,
    rebuild_all_vectors,
    sync_products_from_backend,
    upsert_selected_vectors,
)
from app.schemas.chat_schema import SyncResponse, VectorIdsRequest

router = APIRouter(prefix="/api/v1/ingest", tags=["Data Ingestion & Sync"])


def _require_admin_token(authorization: Optional[str]) -> str:
    if not authorization or not authorization.strip():
        raise HTTPException(status_code=401, detail="Admin authorization token is required")
    return authorization.strip()


def _unwrap_result(status_code: int, payload: Any) -> Any:
    if status_code >= 400:
        raise HTTPException(status_code=status_code, detail=str(payload))
    return payload


@router.post("/sync", response_model=SyncResponse)
async def trigger_sync(
    authorization: Optional[str] = Header(default=None),
) -> SyncResponse:
    """
    Đồng bộ dữ liệu sản phẩm ACTIVE từ Spring Boot (`GET /ptech/products`) vào bảng `rag_product_embeddings`.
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
    Kiểm tra nhanh danh sách sản phẩm đã được nạp vào Vector Store (đọc trực tiếp từ PostgreSQL pgvector nếu sẵn sàng).
    """
    indexed_map = await pgvector_store.list_indexed_vectors()
    return {
        "pgvector_available": bool(pgvector_store._pg_ready),
        "total_products": len(indexed_map),
        "products": [
            {
                "product_id": doc["product_id"],
                "name": doc["name"],
                "brand": doc["brand"],
                "category": doc["category"],
                "min_price": doc["min_price"],
                "in_stock": doc["in_stock"],
                "has_embedding": doc.get("has_embedding", False),
                "updated_at": doc.get("updated_at"),
            }
            for doc in indexed_map.values()
        ],
    }


@router.get("/overview")
async def get_vectors_overview(
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """
    Đối chiếu danh mục sản phẩm (ADMIN) với bảng `rag_product_embeddings` để phân loại:
    pending_upsert (NEW/OUTDATED), inactive_vectors (INACTIVE/ORPHAN), synced_vectors (SYNCED).
    """
    token = _require_admin_token(authorization)
    status_code, data = await get_vector_sync_overview(token)
    return _unwrap_result(status_code, data)


@router.post("/vectors/upsert")
async def upsert_vectors(
    payload: VectorIdsRequest,
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """
    Tạo hoặc cập nhật vector embedding cho các sản phẩm ACTIVE được chọn.
    """
    token = _require_admin_token(authorization)
    status_code, data = await upsert_selected_vectors(payload.product_ids, token)
    return _unwrap_result(status_code, data)


@router.post("/vectors/delete")
async def delete_vectors(
    payload: VectorIdsRequest,
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """
    Xóa vector của các sản phẩm ngừng bán (INACTIVE) hoặc không còn tồn tại khỏi Vector DB.
    """
    token = _require_admin_token(authorization)
    status_code, data = await delete_selected_vectors(payload.product_ids, token)
    return _unwrap_result(status_code, data)


@router.post("/vectors/rebuild")
async def rebuild_vectors(
    authorization: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """
    Tạo lại toàn bộ vector cho các sản phẩm ACTIVE và thay thế atomic trong 1 transaction DB.
    """
    token = _require_admin_token(authorization)
    status_code, data = await rebuild_all_vectors(token)
    return _unwrap_result(status_code, data)
