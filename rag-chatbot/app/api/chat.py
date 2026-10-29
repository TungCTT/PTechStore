from typing import Any, Dict, Optional
from fastapi import APIRouter, Header

from app.agent.orchestrator import orchestrator
from app.clients.redis_client import redis_store
from app.schemas.chat_schema import ChatRequest, ChatResponse

router = APIRouter(prefix="/api/v1/chat", tags=["Chat & Assistant"])


@router.post("", response_model=ChatResponse)
async def chat_endpoint(
    payload: ChatRequest,
    authorization: Optional[str] = Header(default=None),
) -> ChatResponse:
    """
    Endpoint chính xử lý yêu cầu chat của khách hàng:
    - Gợi ý sản phẩm Laptop / Linh kiện PC
    - So sánh thông số kỹ thuật sản phẩm
    - Tra cứu trạng thái đơn hàng (cần JWT token trong header `Authorization` hoặc `access_token`)
    - Tư vấn chính sách bảo hành, đổi trả & thực thi hủy/đổi trả đơn hàng
    """
    return await orchestrator.process_chat(request=payload, header_token=authorization)


@router.get("/history/{session_id}")
async def get_chat_history(session_id: str) -> Dict[str, Any]:
    session = await redis_store.get_session(session_id)
    return {
        "session_id": session_id,
        "messages": session.get("messages", []),
        "recent_products": session.get("recent_products", []),
        "last_order_code": session.get("last_order_code"),
    }


@router.delete("/history/{session_id}")
async def clear_chat_history(session_id: str) -> Dict[str, str]:
    await redis_store.clear_session(session_id)
    return {"status": "cleared", "session_id": session_id}
