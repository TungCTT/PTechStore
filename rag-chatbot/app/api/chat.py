from typing import Any, Dict
from fastapi import APIRouter

from app.agent.orchestrator import orchestrator
from app.clients.redis_client import redis_store
from app.schemas.chat_schema import ChatRequest, ChatResponse

router = APIRouter(prefix="/api/v1/chat", tags=["Chat & Product Recommendation"])


@router.post("", response_model=ChatResponse)
async def chat_endpoint(payload: ChatRequest) -> ChatResponse:
    """
    Endpoint chính xử lý yêu cầu tư vấn & gợi ý sản phẩm Laptop / Linh kiện PC (MVP v1).
    """
    return await orchestrator.process_chat(request=payload)


@router.get("/history/{session_id}")
async def get_chat_history(session_id: str) -> Dict[str, Any]:
    session = await redis_store.get_session(session_id)
    return {
        "session_id": session_id,
        "messages": session.get("messages", []),
        "recent_products": session.get("recent_products", []),
    }


@router.delete("/history/{session_id}")
async def clear_chat_history(session_id: str) -> Dict[str, str]:
    await redis_store.clear_session(session_id)
    return {"status": "cleared", "session_id": session_id}
