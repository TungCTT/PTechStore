import logging
from typing import Any, Dict, List, Optional

from app.agent.prompts import (
    CHITCHAT_SYSTEM_PROMPT,
    COMPARE_SYSTEM_PROMPT,
    ORDER_SYSTEM_PROMPT,
    RECOMMEND_SYSTEM_PROMPT,
    RETURN_CANCEL_SYSTEM_PROMPT,
    ROUTER_SYSTEM_PROMPT,
)
from app.agent.tools import (
    handle_compare_products,
    handle_order_tracking,
    handle_recommend_products,
    handle_return_or_cancel,
)
from app.clients.gemini_client import gemini_client
from app.clients.redis_client import redis_store
from app.schemas.chat_schema import (
    ChatRequest,
    ChatResponse,
    ComparisonTableData,
    IntentType,
    OrderSummary,
    ProductCard,
)

logger = logging.getLogger(__name__)


class ChatOrchestrator:
    """
    Điều phối luồng xử lý chính của RAG Chatbot:
    1. Đọc Session Memory từ Redis
    2. Phân luồng Intent & bóc tách tham số bằng `GEMINI_ROUTER_MODEL`
    3. Gọi Tool tương ứng (Hybrid Search ES / Spring Boot Order & Return APIs)
    4. Sinh câu trả lời chuẩn xác bằng `GEMINI_GENERATOR_MODEL`
    5. Lưu lại lịch sử và ngữ cảnh phiên vào Redis
    """

    async def process_chat(
        self,
        request: ChatRequest,
        header_token: Optional[str] = None,
    ) -> ChatResponse:
        session_id = (request.session_id or "default-session").strip()
        access_token = header_token or request.access_token
        user_message = request.message.strip()

        session_data = await redis_store.get_session(session_id)
        history: List[Dict[str, str]] = session_data.get("messages", [])
        recent_products: List[Dict[str, Any]] = session_data.get("recent_products", [])

        # Bước 1: Routing & Entity Extraction (GEMINI_ROUTER_MODEL)
        decision = await gemini_client.route_query(
            user_message=user_message,
            history=history,
            recent_products=recent_products,
            router_system_prompt=ROUTER_SYSTEM_PROMPT,
        )

        # Nếu câu hỏi quá mơ hồ và Router đã tạo sẵn câu hỏi làm rõ -> Trả về ngay (tiết kiệm 1 vòng gọi LLM)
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
        comparison_data: Optional[ComparisonTableData] = None
        orders: List[OrderSummary] = []
        action_result: Optional[Dict[str, Any]] = None

        # Bước 2: Thực thi nhánh nghiệp vụ tương ứng
        if decision.intent == IntentType.RECOMMEND_PRODUCT:
            recommended_products, context_payload = await handle_recommend_products(decision, user_message)
            system_prompt = RECOMMEND_SYSTEM_PROMPT

        elif decision.intent == IntentType.COMPARE_PRODUCT:
            comparison_data, context_payload = await handle_compare_products(
                decision, session_data, user_message
            )
            recommended_products = comparison_data.products
            system_prompt = COMPARE_SYSTEM_PROMPT

        elif decision.intent == IntentType.ORDER_TRACKING:
            orders, context_payload = await handle_order_tracking(
                decision, session_data, access_token
            )
            system_prompt = ORDER_SYSTEM_PROMPT

        elif decision.intent == IntentType.RETURN_CANCEL:
            orders, action_result, context_payload = await handle_return_or_cancel(
                decision, session_data, access_token, user_message
            )
            system_prompt = RETURN_CANCEL_SYSTEM_PROMPT

        else:
            context_payload = (
                "Cửa hàng PTechStore chuyên cung cấp Laptop Gaming, Laptop Văn phòng, "
                "Linh kiện PC (VGA, CPU, RAM, SSD, Mainboard, PSU, Màn hình) chính hãng."
            )
            system_prompt = CHITCHAT_SYSTEM_PROMPT

        # Bước 3: Tổng hợp câu trả lời bằng GEMINI_GENERATOR_MODEL
        answer = await gemini_client.generate_answer(
            system_prompt=system_prompt,
            user_message=user_message,
            context_payload=context_payload,
            history=history,
        )

        # Bước 4: Cập nhật Session Context vào Redis
        saved_prods = [p.model_dump() for p in recommended_products] if recommended_products else None
        saved_order_code = decision.order_code or (orders[0].order_code if orders else None)
        await redis_store.save_turn(
            session_id=session_id,
            user_message=user_message,
            bot_answer=answer,
            recommended_products=saved_prods,
            order_code=saved_order_code,
        )

        return ChatResponse(
            session_id=session_id,
            intent=decision.intent,
            answer=answer,
            router_metadata=decision.model_dump(),
            recommended_products=recommended_products,
            comparison_data=comparison_data,
            orders=orders,
            action_result=action_result,
        )


orchestrator = ChatOrchestrator()
