from typing import Any, Dict, List, Optional

from app.agent.prompts import (
    CHITCHAT_SYSTEM_PROMPT,
    RECOMMEND_SYSTEM_PROMPT,
    ROUTER_SYSTEM_PROMPT,
)
from app.agent.refund_agent import handle_refund_status, handle_refund_turn
from app.agent.tools import handle_recommend_products
from app.clients.gemini_client import gemini_client
from app.clients.redis_client import _UNSET, redis_store
from app.schemas.chat_schema import (
    ChatRequest,
    ChatResponse,
    IntentType,
    ProductCard,
)


class ChatOrchestrator:
    """
    Điều phối luồng xử lý RAG Chatbot:
    1. Đọc Session Memory từ Redis (bao gồm `refund_flow` nếu đang tạo phiếu hoàn tiền)
    2. Nếu có `refund_flow` đang mở → xử lý qua State Machine hoàn tiền
    3. Ngược lại, phân luồng Intent & bóc tách tham số bằng `GEMINI_ROUTER_MODEL`
    4. Thực thi nhánh tương ứng (Refund / Recommend pgvector / Chitchat) & lưu Redis
    """

    async def process_chat(
        self,
        request: ChatRequest,
        access_token: Optional[str] = None,
    ) -> ChatResponse:
        session_id = (request.session_id or "default-session").strip()
        user_message = request.message.strip()

        session_data = await redis_store.get_session(session_id)
        history: List[Dict[str, str]] = session_data.get("messages", [])
        recent_products: List[Dict[str, Any]] = session_data.get("recent_products", [])
        active_refund_flow = session_data.get("refund_flow")

        switched_from_refund = False

        # Nếu đang dở luồng tạo phiếu hoàn tiền trong session → ưu tiên xử lý tiếp
        if isinstance(active_refund_flow, dict) and active_refund_flow.get("active"):
            outcome = await handle_refund_turn(
                user_message=user_message,
                history=history,
                current_flow=active_refund_flow,
                access_token=access_token,
            )
            if not outcome.switch_to_normal_router:
                await redis_store.save_turn(
                    session_id=session_id,
                    user_message=user_message,
                    bot_answer=outcome.answer,
                    refund_flow=outcome.next_flow,
                )
                return ChatResponse(
                    session_id=session_id,
                    intent=IntentType.REFUND_REQUEST,
                    answer=outcome.answer,
                    refund_ticket=outcome.refund_ticket,
                    refund_flow_step=outcome.refund_flow_step,
                )
            switched_from_refund = True

        # Bước 1: Routing & Filter Extraction (GEMINI_ROUTER_MODEL)
        decision = await gemini_client.route_query(
            user_message=user_message,
            history=history,
            recent_products=recent_products,
            router_system_prompt=ROUTER_SYSTEM_PROMPT,
        )

        # Luồng tạo đơn hoàn tiền
        if decision.intent == IntentType.REFUND_REQUEST:
            outcome = await handle_refund_turn(
                user_message=user_message,
                history=history,
                current_flow=None,
                access_token=access_token,
                initial_order_code=decision.order_code,
                initial_reason=decision.refund_reason,
            )
            await redis_store.save_turn(
                session_id=session_id,
                user_message=user_message,
                bot_answer=outcome.answer,
                refund_flow=outcome.next_flow,
            )
            return ChatResponse(
                session_id=session_id,
                intent=IntentType.REFUND_REQUEST,
                answer=outcome.answer,
                router_metadata=decision.model_dump(),
                refund_ticket=outcome.refund_ticket,
                refund_flow_step=outcome.refund_flow_step,
            )

        # Luồng tra cứu tiến độ phiếu hoàn tiền
        if decision.intent == IntentType.REFUND_STATUS:
            outcome = await handle_refund_status(access_token=access_token)
            await redis_store.save_turn(
                session_id=session_id,
                user_message=user_message,
                bot_answer=outcome.answer,
                refund_flow=None if switched_from_refund else _UNSET,
            )
            return ChatResponse(
                session_id=session_id,
                intent=IntentType.REFUND_STATUS,
                answer=outcome.answer,
                router_metadata=decision.model_dump(),
            )

        # Nếu câu hỏi tư vấn sản phẩm quá mơ hồ, trả về ngay câu hỏi làm rõ
        if decision.needs_clarification and decision.clarification_question:
            await redis_store.save_turn(
                session_id=session_id,
                user_message=user_message,
                bot_answer=decision.clarification_question,
                refund_flow=None if switched_from_refund else _UNSET,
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

        # Bước 3: Tổng hợp câu trả lời bằng GEMINI_GENERATOR_MODEL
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
            refund_flow=None if switched_from_refund else _UNSET,
        )

        return ChatResponse(
            session_id=session_id,
            intent=decision.intent,
            answer=answer,
            router_metadata=decision.model_dump(),
            recommended_products=recommended_products,
        )


orchestrator = ChatOrchestrator()
