from typing import Any, Dict, List

from app.agent.prompts import (
    CHITCHAT_SYSTEM_PROMPT,
    RECOMMEND_SYSTEM_PROMPT,
    ROUTER_SYSTEM_PROMPT,
)
from app.agent.tools import handle_recommend_products
from app.clients.gemini_client import gemini_client
from app.clients.redis_client import redis_store
from app.schemas.chat_schema import (
    ChatRequest,
    ChatResponse,
    IntentType,
    ProductCard,
)


class ChatOrchestrator:
    """
    Điều phối luồng xử lý RAG Chatbot MVP v1 (Tập trung Gợi ý Sản phẩm với pgvector):
    1. Đọc Session Memory từ Redis
    2. Phân luồng Intent & bóc tách bộ lọc (`brand`, `category`, `min_price`, `max_price`, `semantic_query`) bằng `GEMINI_ROUTER_MODEL`
    3. Truy vấn Hybrid Search trên PostgreSQL `pgvector` (SQL Filter + Vector Cosine Similarity + Keyword Boost)
    4. Sinh câu trả lời tư vấn bằng `GEMINI_GENERATOR_MODEL`
    5. Lưu lại lịch sử hội thoại vào Redis
    """

    async def process_chat(self, request: ChatRequest) -> ChatResponse:
        session_id = (request.session_id or "default-session").strip()
        user_message = request.message.strip()

        session_data = await redis_store.get_session(session_id)
        history: List[Dict[str, str]] = session_data.get("messages", [])
        recent_products: List[Dict[str, Any]] = session_data.get("recent_products", [])

        # Bước 1: Routing & Filter Extraction (GEMINI_ROUTER_MODEL)
        decision = await gemini_client.route_query(
            user_message=user_message,
            history=history,
            recent_products=recent_products,
            router_system_prompt=ROUTER_SYSTEM_PROMPT,
        )

        # Nếu câu hỏi quá mơ hồ, trả về ngay câu hỏi làm rõ mà không cần gọi LLM lần 2
        if decision.needs_clarification and decision.clarification_question:
            await redis_store.save_turn(
                session_id=session_id,
                user_message=user_message,
                bot_answer=decision.clarification_question,
            )
            return ChatResponse(
                session_id=session_id,
                intent=decision.intent,
                answer=decision.clarification_question,
                router_metadata=decision.model_dump(),
            )

        recommended_products: List[ProductCard] = []

        # Bước 2: Truy xuất sản phẩm từ pgvector
        if decision.intent == IntentType.RECOMMEND_PRODUCT:
            recommended_products, context_payload = await handle_recommend_products(decision, user_message)
            system_prompt = RECOMMEND_SYSTEM_PROMPT
        else:
            context_payload = (
                "Cửa hàng PTechStore chuyên cung cấp Laptop Gaming, Laptop Văn phòng, "
                "Linh kiện PC (VGA, CPU, RAM, SSD, Mainboard, PSU, Màn hình) chính hãng."
            )
            system_prompt = CHITCHAT_SYSTEM_PROMPT

        # Bước 3: Tổng hợp câu trả lời tư vấn bằng GEMINI_GENERATOR_MODEL
        answer = await gemini_client.generate_answer(
            system_prompt=system_prompt,
            user_message=user_message,
            context_payload=context_payload,
            history=history,
        )

        # Bước 4: Lưu lịch sử & sản phẩm vừa gợi ý vào Redis
        saved_prods = [p.model_dump() for p in recommended_products] if recommended_products else None
        await redis_store.save_turn(
            session_id=session_id,
            user_message=user_message,
            bot_answer=answer,
            recommended_products=saved_prods,
        )

        return ChatResponse(
            session_id=session_id,
            intent=decision.intent,
            answer=answer,
            router_metadata=decision.model_dump(),
            recommended_products=recommended_products,
        )


orchestrator = ChatOrchestrator()
