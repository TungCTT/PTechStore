import logging
import re
import time
from typing import Any, Dict, List, Optional

from app.agent.fast_flows import (
    handle_member_tier_info,
    handle_promotion_info,
    handle_shop_policy,
    handle_short_chitchat,
)
from app.agent.local_intent_router import LocalRouteDecision, local_intent_router
from app.agent.prompts import (
    CHITCHAT_SYSTEM_PROMPT,
    RECOMMEND_SYSTEM_PROMPT,
    ROUTER_SYSTEM_PROMPT,
)
from app.agent.refund_agent import handle_refund_status, handle_refund_turn
from app.agent.tools import handle_recommend_products
from app.clients.gemini_client import gemini_client
from app.clients.redis_client import _UNSET, redis_store
from app.logging_config import log_routing_event, mask_pii
from app.schemas.chat_schema import (
    ChatRequest,
    ChatResponse,
    IntentType,
    ProductCard,
)

logger = logging.getLogger(__name__)
_ORDER_CODE_RE = re.compile(r"\b(ORD-\d{8}-\d+)\b", re.IGNORECASE)
_GENERIC_PRODUCT_PREFIXES = (
    "màn hình gaming ",
    "màn hình ",
    "laptop gaming ",
    "laptop văn phòng ",
    "laptop ",
    "tai nghe gaming ",
    "tai nghe ",
    "bàn phím cơ ",
    "bàn phím ",
    "chuột gaming ",
    "chuột ",
    "card màn hình ",
    "nguồn máy tính ",
    "tản nhiệt cpu ",
    "tản nhiệt case ",
    "ổ cứng ssd ",
    "ổ cứng hdd ",
    "case máy tính ",
)


def _normalize_match_text(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").lower()).strip()


def _filter_mentioned_products(answer: str, products: List[ProductCard]) -> List[ProductCard]:
    """
    Chỉ giữ lại các product card thực sự được Generator nhắc tới trong câu trả lời
    (tránh hiển thị các card ngoài ý muốn khi LLM chỉ tư vấn 1-2 sản phẩm phù hợp nhất).
    Nếu câu trả lời không nêu tên cụ thể nào (VD: câu chung hoặc fallback), giữ nguyên danh sách gốc.
    """
    if not products or not answer:
        return products

    norm_answer = _normalize_match_text(answer)
    if not norm_answer:
        return products

    matched: List[ProductCard] = []
    for prod in products:
        norm_name = _normalize_match_text(prod.name)
        if not norm_name:
            continue

        candidates = [norm_name]
        for prefix in _GENERIC_PRODUCT_PREFIXES:
            if norm_name.startswith(prefix):
                stripped = norm_name[len(prefix):].strip()
                if len(stripped) >= 4:
                    candidates.append(stripped)
                break

        if any(cand in norm_answer for cand in candidates):
            matched.append(prod)

    return matched if matched else products


class ChatOrchestrator:
    """
    Điều phối luồng xử lý RAG Chatbot:
    1. Đọc Session Memory từ Redis (bao gồm `refund_flow` nếu đang tạo phiếu hoàn tiền)
    2. Nếu có `refund_flow` đang mở → xử lý qua State Machine hoàn tiền
    3. Thử định tuyến bằng Local DL Intent Router (kèm OOD Rejection Gate) cho 5 fast-path routes (0 LLM)
    4. Nếu câu ngoài tập train / confidence thấp / quá dài / cần trích xuất slot → fallback sang Gemini Router
    5. Thực thi nhánh tương ứng, ghi log routing/latency & lưu Redis
    """

    def _record_turn_log(
        self,
        *,
        session_id: str,
        user_message: str,
        routed_by: str,
        intent: str,
        llm_calls: int,
        t_start: float,
        local_decision: Optional[LocalRouteDecision] = None,
        llm_router_ms: float = 0.0,
        rag_ms: float = 0.0,
        llm_gen_ms: float = 0.0,
        recommended_count: int = 0,
        refund_flow_step: Optional[str] = None,
    ) -> None:
        total_ms = (time.perf_counter() - t_start) * 1000.0
        conf = local_decision.confidence if local_decision else 0.0
        local_ms = local_decision.latency_ms if local_decision else 0.0
        fallback_reason = local_decision.fallback_reason if local_decision else None
        model_type = local_decision.model_type if local_decision else None

        logger.info(
            "ChatTurn | session=%s | routed_by=%s | intent=%s | conf=%.4f | reason=%s | "
            "llm_calls=%d | local_ms=%.1f | llm_router_ms=%.1f | rag_ms=%.1f | llm_gen_ms=%.1f | total_ms=%.1f",
            session_id,
            routed_by,
            intent,
            conf,
            fallback_reason or "-",
            llm_calls,
            local_ms,
            llm_router_ms,
            rag_ms,
            llm_gen_ms,
            total_ms,
        )

        log_routing_event(
            {
                "session_id": session_id,
                "message": mask_pii(user_message),
                "routed_by": routed_by,
                "model_type": model_type,
                "intent": intent,
                "confidence": round(conf, 4),
                "fallback_reason": fallback_reason,
                "oov_ratio": round(local_decision.oov_ratio, 4) if local_decision else None,
                "centroid_distance": round(local_decision.centroid_distance, 4)
                if (local_decision and local_decision.centroid_distance is not None)
                else None,
                "llm_calls": llm_calls,
                "local_ms": round(local_ms, 2),
                "llm_router_ms": round(llm_router_ms, 2),
                "rag_ms": round(rag_ms, 2),
                "llm_gen_ms": round(llm_gen_ms, 2),
                "total_ms": round(total_ms, 2),
                "recommended_count": recommended_count,
                "refund_flow_step": refund_flow_step,
            }
        )

    async def _execute_fast_flow(
        self,
        intent: IntentType,
        session_id: str,
        user_message: str,
        history: List[Dict[str, str]],
        access_token: Optional[str],
        switched_from_refund: bool,
        router_metadata: Dict[str, Any],
        initial_order_code: Optional[str] = None,
        initial_reason: Optional[str] = None,
    ) -> ChatResponse:
        if intent == IntentType.REFUND_REQUEST:
            order_code = initial_order_code
            if not order_code:
                match = _ORDER_CODE_RE.search(user_message)
                if match:
                    order_code = match.group(1).upper()
            outcome = await handle_refund_turn(
                user_message=user_message,
                history=history,
                current_flow=None,
                access_token=access_token,
                initial_order_code=order_code,
                initial_reason=initial_reason,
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
                router_metadata=router_metadata,
                refund_ticket=outcome.refund_ticket,
                refund_flow_step=outcome.refund_flow_step,
            )

        if intent == IntentType.SHORT_CHITCHAT:
            answer = handle_short_chitchat()
        elif intent == IntentType.PROMOTION_INFO:
            answer = await handle_promotion_info()
        elif intent == IntentType.MEMBER_TIER_INFO:
            answer = await handle_member_tier_info(access_token=access_token)
        elif intent == IntentType.SHOP_POLICY:
            answer = handle_shop_policy()
        else:
            answer = handle_short_chitchat()

        await redis_store.save_turn(
            session_id=session_id,
            user_message=user_message,
            bot_answer=answer,
            refund_flow=None if switched_from_refund else _UNSET,
        )
        return ChatResponse(
            session_id=session_id,
            intent=intent,
            answer=answer,
            router_metadata=router_metadata,
        )

    async def process_chat(
        self,
        request: ChatRequest,
        access_token: Optional[str] = None,
    ) -> ChatResponse:
        t_start = time.perf_counter()
        session_id = (request.session_id or "default-session").strip()
        user_message = request.message.strip()

        session_data = await redis_store.get_session(session_id)
        history: List[Dict[str, str]] = session_data.get("messages", [])
        recent_products: List[Dict[str, Any]] = session_data.get("recent_products", [])
        active_refund_flow = session_data.get("refund_flow")

        switched_from_refund = False

        # Bước 0: Nếu đang dở luồng tạo phiếu hoàn tiền trong session → ưu tiên xử lý tiếp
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
                self._record_turn_log(
                    session_id=session_id,
                    user_message=user_message,
                    routed_by="refund_state_machine",
                    intent=IntentType.REFUND_REQUEST.value,
                    llm_calls=1,
                    t_start=t_start,
                    refund_flow_step=outcome.refund_flow_step,
                )
                return ChatResponse(
                    session_id=session_id,
                    intent=IntentType.REFUND_REQUEST,
                    answer=outcome.answer,
                    refund_ticket=outcome.refund_ticket,
                    refund_flow_step=outcome.refund_flow_step,
                )
            switched_from_refund = True

        # Bước 1: Local DL Intent Router (kèm OOD Gate) cho 5 fast-path routes (0 LLM)
        local_decision = local_intent_router.route(user_message)
        if local_decision.accepted and local_decision.intent:
            fast_intent = IntentType(local_decision.intent)
            resp = await self._execute_fast_flow(
                intent=fast_intent,
                session_id=session_id,
                user_message=user_message,
                history=history,
                access_token=access_token,
                switched_from_refund=switched_from_refund,
                router_metadata={
                    "routed_by": "local_dl",
                    "local_router_trace": local_decision.to_trace(),
                },
            )
            self._record_turn_log(
                session_id=session_id,
                user_message=user_message,
                routed_by="local_dl",
                intent=fast_intent.value,
                llm_calls=0,
                t_start=t_start,
                local_decision=local_decision,
                refund_flow_step=resp.refund_flow_step,
            )
            return resp

        # Bước 2: Fallback sang Gemini Router (câu dài, OOD / ngoài tập train, hoặc cần trích xuất slot)
        t_router = time.perf_counter()
        decision = await gemini_client.route_query(
            user_message=user_message,
            history=history,
            recent_products=recent_products,
            router_system_prompt=ROUTER_SYSTEM_PROMPT,
        )
        llm_router_ms = (time.perf_counter() - t_router) * 1000.0
        llm_metadata = {
            **decision.model_dump(),
            "routed_by": "llm_fallback",
            "local_router_trace": local_decision.to_trace(),
        }

        # Các fast-path routes khi đi qua LLM fallback (VD: câu dài hoặc kèm lý do)
        if decision.intent in (
            IntentType.REFUND_REQUEST,
            IntentType.SHORT_CHITCHAT,
            IntentType.PROMOTION_INFO,
            IntentType.MEMBER_TIER_INFO,
            IntentType.SHOP_POLICY,
        ):
            resp = await self._execute_fast_flow(
                intent=decision.intent,
                session_id=session_id,
                user_message=user_message,
                history=history,
                access_token=access_token,
                switched_from_refund=switched_from_refund,
                router_metadata=llm_metadata,
                initial_order_code=decision.order_code,
                initial_reason=decision.refund_reason,
            )
            self._record_turn_log(
                session_id=session_id,
                user_message=user_message,
                routed_by="llm_fallback",
                intent=decision.intent.value,
                llm_calls=1,
                t_start=t_start,
                local_decision=local_decision,
                llm_router_ms=llm_router_ms,
                refund_flow_step=resp.refund_flow_step,
            )
            return resp

        # Luồng tra cứu tiến độ phiếu hoàn tiền
        if decision.intent == IntentType.REFUND_STATUS:
            outcome = await handle_refund_status(access_token=access_token)
            await redis_store.save_turn(
                session_id=session_id,
                user_message=user_message,
                bot_answer=outcome.answer,
                refund_flow=None if switched_from_refund else _UNSET,
            )
            self._record_turn_log(
                session_id=session_id,
                user_message=user_message,
                routed_by="llm_fallback",
                intent=IntentType.REFUND_STATUS.value,
                llm_calls=1,
                t_start=t_start,
                local_decision=local_decision,
                llm_router_ms=llm_router_ms,
            )
            return ChatResponse(
                session_id=session_id,
                intent=IntentType.REFUND_STATUS,
                answer=outcome.answer,
                router_metadata=llm_metadata,
            )

        # Nếu câu hỏi tư vấn sản phẩm quá mơ hồ, trả về ngay câu hỏi làm rõ
        if decision.needs_clarification and decision.clarification_question:
            await redis_store.save_turn(
                session_id=session_id,
                user_message=user_message,
                bot_answer=decision.clarification_question,
                refund_flow=None if switched_from_refund else _UNSET,
            )
            self._record_turn_log(
                session_id=session_id,
                user_message=user_message,
                routed_by="llm_fallback",
                intent=decision.intent.value,
                llm_calls=1,
                t_start=t_start,
                local_decision=local_decision,
                llm_router_ms=llm_router_ms,
            )
            return ChatResponse(
                session_id=session_id,
                intent=decision.intent,
                answer=decision.clarification_question,
                router_metadata=llm_metadata,
            )

        recommended_products: List[ProductCard] = []
        rag_ms = 0.0

        # Bước 3: Truy xuất sản phẩm từ pgvector
        if decision.intent == IntentType.RECOMMEND_PRODUCT:
            t_rag = time.perf_counter()
            recommended_products, context_payload = await handle_recommend_products(decision, user_message)
            rag_ms = (time.perf_counter() - t_rag) * 1000.0
            system_prompt = RECOMMEND_SYSTEM_PROMPT
        else:
            context_payload = (
                "Cửa hàng PTechStore chuyên cung cấp Laptop Gaming, Laptop Văn phòng, "
                "Linh kiện PC (VGA, CPU, RAM, SSD, Mainboard, PSU, Màn hình) chính hãng."
            )
            system_prompt = CHITCHAT_SYSTEM_PROMPT

        # Bước 4: Tổng hợp câu trả lời bằng GEMINI_GENERATOR_MODEL
        t_gen = time.perf_counter()
        answer = await gemini_client.generate_answer(
            system_prompt=system_prompt,
            user_message=user_message,
            context_payload=context_payload,
            history=history,
        )
        llm_gen_ms = (time.perf_counter() - t_gen) * 1000.0

        if decision.intent == IntentType.RECOMMEND_PRODUCT and recommended_products:
            recommended_products = _filter_mentioned_products(answer, recommended_products)

        # Bước 5: Lưu lịch sử & sản phẩm vừa gợi ý vào Redis
        saved_prods = [p.model_dump() for p in recommended_products] if recommended_products else None
        await redis_store.save_turn(
            session_id=session_id,
            user_message=user_message,
            bot_answer=answer,
            recommended_products=saved_prods,
            refund_flow=None if switched_from_refund else _UNSET,
        )

        self._record_turn_log(
            session_id=session_id,
            user_message=user_message,
            routed_by="llm_fallback",
            intent=decision.intent.value,
            llm_calls=2,
            t_start=t_start,
            local_decision=local_decision,
            llm_router_ms=llm_router_ms,
            rag_ms=rag_ms,
            llm_gen_ms=llm_gen_ms,
            recommended_count=len(recommended_products),
        )

        return ChatResponse(
            session_id=session_id,
            intent=decision.intent,
            answer=answer,
            router_metadata=llm_metadata,
            recommended_products=recommended_products,
        )


orchestrator = ChatOrchestrator()
