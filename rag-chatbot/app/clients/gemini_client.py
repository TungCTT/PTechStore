import asyncio
import json
import logging
import re
from typing import Any, Callable, Coroutine, Dict, List, Optional, Tuple

from google import genai
from google.genai import types

from app.config import get_settings
from app.schemas.chat_schema import (
    IntentType,
    RefundAction,
    RefundStep,
    RefundTurnExtraction,
    RouterDecision,
)

logger = logging.getLogger(__name__)

_ORDER_CODE_RE = re.compile(r"\b(ORD-\d{8}-\d+)\b", re.IGNORECASE)
_PHONE_RE = re.compile(r"(\+84[\d\s.\-]{8,12}|0[\d\s.\-]{8,12})")

_TRANSIENT_GEMINI_MARKERS = (
    "503",
    "unavailable",
    "429",
    "resource_exhausted",
    "high demand",
    "overloaded",
    "timeout",
    "timed out",
)

# Canonical category names ordered from most specific to general to avoid substring collisions
# (e.g. "tản nhiệt cpu" before "cpu", "ổ cứng ssd" before "ổ cứng").
_FALLBACK_CATEGORY_RULES: List[Tuple[str, Tuple[str, ...]]] = [
    ("Tản nhiệt CPU", ("tản nhiệt cpu", "tan nhiet cpu", "tản nhiệt nước", "cpu cooler", "aio")),
    ("Tản nhiệt Case", ("tản nhiệt case", "tan nhiet case", "quạt case", "fan case")),
    ("Ổ cứng SSD", ("ổ cứng ssd", "o cung ssd", "ssd", "nvme")),
    ("Ổ cứng HDD", ("ổ cứng hdd", "o cung hdd", "hdd", "ổ cứng cơ")),
    ("VGA - Card màn hình", ("vga - card màn hình", "card màn hình", "card đồ họa", "graphics card", "vga", "gpu")),
    ("Nguồn máy tính", ("nguồn máy tính", "nguon may tinh", "nguồn", "psu")),
    ("Case máy tính", ("case máy tính", "case may tinh", "vỏ case", "case")),
    ("Mainboard", ("mainboard", "bo mạch chủ", "main")),
    ("Màn hình", ("màn hình", "man hinh", "monitor")),
    ("Tai nghe", ("tai nghe gaming", "tai nghe", "headset", "headphone")),
    ("Bàn phím", ("bàn phím", "ban phim", "keyboard")),
    ("Chuột", ("chuột", "chuot", "mouse")),
    ("Laptop", ("laptop gaming", "laptop văn phòng", "máy tính xách tay", "macbook", "laptop")),
    ("CPU", ("vi xử lý", "bộ xử lý", "processor", "cpu")),
    ("RAM", ("ram pc", "bộ nhớ ram", "ram")),
]

_ASCII_BOUNDARY_ALIASES = {
    "aio",
    "ssd",
    "nvme",
    "hdd",
    "vga",
    "gpu",
    "psu",
    "case",
    "main",
    "cpu",
    "ram",
    "mouse",
    "headset",
    "headphone",
    "keyboard",
    "monitor",
    "laptop",
    "macbook",
    "processor",
}

_FALLBACK_BRANDS: List[Tuple[str, str]] = [
    ("steelseries", "SteelSeries"),
    ("sennheiser", "Sennheiser"),
    ("kingston", "Kingston"),
    ("gigabyte", "Gigabyte"),
    ("logitech", "Logitech"),
    ("keychron", "Keychron"),
    ("samsung", "Samsung"),
    ("corsair", "Corsair"),
    ("hyperx", "HyperX"),
    ("lenovo", "Lenovo"),
    ("apple", "Apple"),
    ("razer", "Razer"),
    ("intel", "Intel"),
    ("akko", "Akko"),
    ("acer", "Acer"),
    ("dell", "Dell"),
    ("asus", "ASUS"),
    ("sony", "Sony"),
    ("bose", "Bose"),
    ("msi", "MSI"),
    ("amd", "AMD"),
    ("jbl", "JBL"),
    ("hp", "HP"),
    ("lg", "LG"),
]


def _extract_category_from_text(text: str) -> Optional[str]:
    lowered = (text or "").lower().strip()
    if not lowered:
        return None
    for canonical, aliases in _FALLBACK_CATEGORY_RULES:
        for alias in aliases:
            if alias in _ASCII_BOUNDARY_ALIASES:
                if re.search(rf"(?<!\w){re.escape(alias)}(?!\w)", lowered):
                    return canonical
            elif alias in lowered:
                return canonical
    return None


class GeminiClient:
    """
    Wrapper quản lý cấu hình LLM Google Gemini:
    - Router Model (`GEMINI_ROUTER_MODEL`, temperature=0.0, Structured JSON Output)
    - Generator Model (`GEMINI_GENERATOR_MODEL`, tổng hợp lời tư vấn sản phẩm)
    - Embedding Model (`gemini-embedding-001`, 768 chiều lưu vào pgvector)
    """

    def __init__(self) -> None:
        self.settings = get_settings()
        self._client: Optional[genai.Client] = None

    @property
    def is_configured(self) -> bool:
        api_key = (self.settings.GEMINI_API_KEY or "").strip()
        return bool(api_key and api_key != "your_gemini_api_key_here")

    def _get_client(self) -> Optional[genai.Client]:
        if not self.is_configured:
            return None
        if self._client is None:
            self._client = genai.Client(
                api_key=self.settings.GEMINI_API_KEY.strip(),
                http_options=types.HttpOptions(api_version="v1beta"),
            )
        return self._client

    def _thinking_config(self) -> Optional[types.ThinkingConfig]:
        budget = getattr(self.settings, "GEMINI_THINKING_BUDGET", None)
        if budget is not None and int(budget) > 0:
            return types.ThinkingConfig(thinking_budget=int(budget))
        return None

    def _is_transient_error(self, exc: Exception) -> bool:
        msg = str(exc).lower()
        return any(marker in msg for marker in _TRANSIENT_GEMINI_MARKERS)

    async def _generate_with_retry(
        self,
        coro_factory: Callable[[], Coroutine[Any, Any, Any]],
        *,
        max_attempts: int = 3,
        base_delay: float = 0.5,
    ) -> Any:
        last_exc: Optional[Exception] = None
        for attempt in range(max_attempts):
            try:
                return await coro_factory()
            except Exception as exc:
                last_exc = exc
                if attempt + 1 >= max_attempts or not self._is_transient_error(exc):
                    raise
                delay = base_delay * (2 ** attempt)
                logger.warning(
                    "Transient Gemini error (attempt %d/%d, retrying in %.2fs): %s",
                    attempt + 1,
                    max_attempts,
                    delay,
                    exc,
                )
                await asyncio.sleep(delay)
        if last_exc is not None:
            raise last_exc
        return None

    async def embed_text(self, text: str, task_type: str = "RETRIEVAL_DOCUMENT") -> Optional[List[float]]:
        client = self._get_client()
        if not client or not text.strip():
            return None
        try:
            response = await client.aio.models.embed_content(
                model=self.settings.GEMINI_EMBEDDING_MODEL,
                contents=text,
                config=types.EmbedContentConfig(
                    task_type=task_type,
                    output_dimensionality=self.settings.EMBEDDING_DIMENSION,
                ),
            )
            if response.embeddings and len(response.embeddings) > 0:
                return list(response.embeddings[0].values)
        except Exception as exc:
            logger.warning("Gemini embedding failed (falling back to keyword match): %s", exc)
        return None

    async def route_query(
        self,
        user_message: str,
        history: List[Dict[str, str]],
        recent_products: List[Dict[str, Any]],
        router_system_prompt: str,
    ) -> RouterDecision:
        client = self._get_client()
        if not client:
            return self._fallback_rule_router(user_message, history=history)

        history_str = "\n".join(
            [f"- {msg.get('role', 'user')}: {msg.get('content', '')}" for msg in history[-6:]]
        )
        recent_prod_names = [p.get("name", "") for p in recent_products[:5] if p.get("name")]

        prompt = (
            f"Lịch sử hội thoại gần đây:\n{history_str or '(Chưa có)'}\n\n"
            f"Các sản phẩm vừa gợi ý ở lượt trước: {json.dumps(recent_prod_names, ensure_ascii=False)}\n\n"
            f"Tin nhắn hiện tại của khách hàng: \"{user_message}\"\n"
        )

        try:
            response = await self._generate_with_retry(
                lambda: client.aio.models.generate_content(
                    model=self.settings.GEMINI_ROUTER_MODEL,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=router_system_prompt,
                        temperature=0.0,
                        response_mime_type="application/json",
                        response_schema=RouterDecision,
                        thinking_config=self._thinking_config(),
                    ),
                )
            )
            if response and response.text:
                return RouterDecision.model_validate_json(response.text)
        except Exception as exc:
            logger.error("Gemini router call failed, using fallback rule router: %s", exc)

        return self._fallback_rule_router(user_message, history=history)

    async def extract_refund_turn(
        self,
        user_message: str,
        history: List[Dict[str, str]],
        flow_state: Dict[str, Any],
        extractor_system_prompt: str,
    ) -> RefundTurnExtraction:
        client = self._get_client()
        if not client:
            return self._fallback_refund_extractor(user_message, flow_state)

        history_str = "\n".join(
            [f"- {msg.get('role', 'user')}: {msg.get('content', '')}" for msg in history[-6:]]
        )
        safe_state = {
            "step": flow_state.get("step"),
            "order_code": flow_state.get("order_code"),
            "candidate_orders": flow_state.get("candidate_orders", []),
            "suggested_phone": (flow_state.get("eligibility_data") or {}).get("suggestedPhone"),
            "reason": flow_state.get("reason"),
            "contact_phone": flow_state.get("contact_phone"),
            "phone_confirmed": flow_state.get("phone_confirmed"),
        }
        prompt = (
            f"TRẠNG THÁI LUỒNG HIỆN TẠI:\n{json.dumps(safe_state, ensure_ascii=False, indent=2)}\n\n"
            f"Lịch sử hội thoại gần đây:\n{history_str or '(Chưa có)'}\n\n"
            f"Tin nhắn mới nhất của khách hàng: \"{user_message}\"\n"
        )

        try:
            response = await self._generate_with_retry(
                lambda: client.aio.models.generate_content(
                    model=self.settings.GEMINI_ROUTER_MODEL,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=extractor_system_prompt,
                        temperature=0.0,
                        response_mime_type="application/json",
                        response_schema=RefundTurnExtraction,
                        thinking_config=self._thinking_config(),
                    ),
                )
            )
            if response and response.text:
                return RefundTurnExtraction.model_validate_json(response.text)
        except Exception as exc:
            logger.error("Gemini refund extractor failed, using fallback: %s", exc)

        return self._fallback_refund_extractor(user_message, flow_state)

    async def generate_answer(
        self,
        system_prompt: str,
        user_message: str,
        context_payload: str,
        history: List[Dict[str, str]],
    ) -> str:
        client = self._get_client()
        if not client:
            return self._fallback_template_generator(user_message, context_payload)

        history_str = "\n".join(
            [f"{msg.get('role', 'user').upper()}: {msg.get('content', '')}" for msg in history[-6:]]
        )
        full_prompt = (
            f"=== LỊCH SỬ HỘI THOẠI GẦN ĐÂY ===\n{history_str or '(Mới bắt đầu)'}\n\n"
            f"=== DANH SÁCH SẢN PHẨM TỪ HỆ THỐNG PTECHSTORE ===\n{context_payload}\n\n"
            f"=== YÊU CẦU CỦA KHÁCH HÀNG ===\n{user_message}\n\n"
            "Hãy tư vấn và gợi ý sản phẩm cho khách hàng bằng tiếng Việt rõ ràng, thân thiện, chuyên nghiệp. "
            "Tuyệt đối chỉ tư vấn các sản phẩm có trong dữ liệu hệ thống ở trên, không tự bịa giá hoặc cấu hình."
        )

        try:
            response = await self._generate_with_retry(
                lambda: client.aio.models.generate_content(
                    model=self.settings.GEMINI_GENERATOR_MODEL,
                    contents=full_prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        temperature=0.25,
                        thinking_config=self._thinking_config(),
                    ),
                )
            )
            if response and response.text:
                return response.text.strip()
        except Exception as exc:
            logger.error("Gemini generator call failed: %s", exc)

        return self._fallback_template_generator(user_message, context_payload)

    def _fallback_rule_router(
        self,
        user_message: str,
        history: Optional[List[Dict[str, str]]] = None,
    ) -> RouterDecision:
        msg_lower = user_message.lower().strip()

        status_keywords = [
            "trạng thái hoàn", "tiến độ hoàn", "phiếu hoàn của tôi",
            "kiểm tra phiếu hoàn", "đơn hoàn tiền của tôi", "xem yêu cầu hoàn",
        ]
        if any(kw in msg_lower for kw in status_keywords) or "ref-" in msg_lower:
            return RouterDecision(intent=IntentType.REFUND_STATUS, semantic_query=user_message)

        policy_keywords = [
            "chính sách", "quy định", "bảo hành", "đổi trả trong bao lâu",
            "hoàn tiền trong bao lâu", "thanh toán", "giao hàng", "vận chuyển",
        ]
        if any(kw in msg_lower for kw in policy_keywords):
            return RouterDecision(intent=IntentType.SHOP_POLICY, semantic_query=user_message)

        refund_keywords = [
            "hoàn tiền", "refund", "trả hàng", "phiếu hoàn",
            "tạo đơn hoàn", "yêu cầu hoàn", "đổi trả",
        ]
        order_match = _ORDER_CODE_RE.search(user_message)
        if any(kw in msg_lower for kw in refund_keywords) or order_match:
            order_code = order_match.group(1).upper() if order_match else None
            reason_match = re.search(r"(?:vì|do|lý do)\s+(.+)", user_message, re.IGNORECASE)
            refund_reason = reason_match.group(1).strip() if reason_match else None
            return RouterDecision(
                intent=IntentType.REFUND_REQUEST,
                order_code=order_code,
                refund_reason=refund_reason,
                semantic_query=user_message,
            )

        tier_keywords = [
            "hạng thành viên", "hạng của tôi", "điểm tích lũy", "tích điểm",
            "membership", "member tier", "lên hạng", "hạng bạc", "hạng vàng",
            "hạng đồng", "bạch kim", "bronze", "silver", "gold", "platinum",
        ]
        if any(kw in msg_lower for kw in tier_keywords):
            return RouterDecision(intent=IntentType.MEMBER_TIER_INFO, semantic_query=user_message)

        category = _extract_category_from_text(msg_lower)
        prod_keywords = [
            "laptop", "pc", "máy tính", "vga", "card", "rtx", "cpu", "ram", "ssd",
            "màn hình", "nguồn", "mainboard", "tai nghe", "headset", "headphone",
            "chuột", "mouse", "bàn phím", "keyboard", "tản nhiệt", "ổ cứng", "case", "psu",
            "tư vấn", "gợi ý", "mua", "tầm giá", "triệu", "chơi game", "gaming",
            "văn phòng", "đồ họa", "lập trình", "code", "nghe nhạc",
        ]
        if category is not None or any(kw in msg_lower for kw in prod_keywords):
            if category is None and history:
                for msg in reversed(history[-4:]):
                    inferred = _extract_category_from_text(msg.get("content", ""))
                    if inferred is not None:
                        category = inferred
                        break

            brand = None
            for raw_brand, canonical_brand in _FALLBACK_BRANDS:
                if re.search(rf"(?<!\w){re.escape(raw_brand)}(?!\w)", msg_lower):
                    brand = canonical_brand
                    break

            max_price = None
            min_price = None
            price_match = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:triệu|tr|m\b|củ)", msg_lower)
            if price_match:
                val = float(price_match.group(1).replace(",", ".")) * 1_000_000
                if any(kw in msg_lower for kw in ("dưới", "tối đa", "đổ lại", "đổ xuống", "trở xuống", "trở lại", "không quá", "<=")):
                    max_price = val
                elif any(kw in msg_lower for kw in ("trên", "từ", "tối thiểu", "trở lên", ">=")):
                    min_price = val
                else:
                    min_price = val * 0.8
                    max_price = val * 1.2

            return RouterDecision(
                intent=IntentType.RECOMMEND_PRODUCT,
                semantic_query=user_message,
                category=category,
                brand=brand,
                min_price=min_price,
                max_price=max_price,
            )

        promo_keywords = [
            "khuyến mãi", "khuyến mại", "giảm giá", "ưu đãi", "voucher",
            "mã giảm", "flash sale", "khuyen mai", "giam gia",
        ]
        if any(kw in msg_lower for kw in promo_keywords):
            return RouterDecision(intent=IntentType.PROMOTION_INFO, semantic_query=user_message)

        short_greet_keywords = {"hi", "hello", "hey", "xin chào", "chào", "chào shop", "cảm ơn", "thanks", "thank you", "tạm biệt", "bye"}
        if msg_lower in short_greet_keywords or (len(msg_lower.split()) <= 5 and any(g in msg_lower for g in ("xin chào", "chào shop", "chào bạn", "cảm ơn"))):
            return RouterDecision(intent=IntentType.SHORT_CHITCHAT, semantic_query=user_message)

        return RouterDecision(intent=IntentType.CHITCHAT, semantic_query=user_message)

    def _fallback_refund_extractor(self, user_message: str, flow_state: Dict[str, Any]) -> RefundTurnExtraction:
        msg = user_message.strip()
        msg_lower = msg.lower()
        step = flow_state.get("step", RefundStep.AWAIT_ORDER_CODE.value)

        cancel_phrases = ["hủy", "thôi không", "không hoàn nữa", "bỏ qua", "dừng lại", "cancel"]
        if any(p in msg_lower for p in cancel_phrases):
            return RefundTurnExtraction(action=RefundAction.CANCEL)

        switch_phrases = ["tư vấn mua", "gợi ý laptop", "mua laptop", "tìm vga", "tìm màn hình", "xem sản phẩm"]
        if any(p in msg_lower for p in switch_phrases):
            return RefundTurnExtraction(action=RefundAction.SWITCH_TOPIC)

        order_match = _ORDER_CODE_RE.search(msg)
        order_code = order_match.group(1).upper() if order_match else None

        phone_match = _PHONE_RE.search(msg)
        new_phone = re.sub(r"[\s.\-]", "", phone_match.group(1)) if phone_match else None

        confirm_words = {"ok", "đồng ý", "xác nhận", "đúng rồi", "tạo đi", "gửi đi", "confirm", "chốt"}
        use_suggested = None
        if any(w in msg_lower for w in ["dùng số cũ", "số cũ", "giữ nguyên", "đúng số", "số trên", "dùng số đó"]):
            use_suggested = True

        if step == RefundStep.AWAIT_FINAL_CONFIRM.value:
            if any(w in msg_lower for w in ["sửa", "đổi lại", "thay đổi"]):
                cleaned_reason = None
                if not new_phone and not order_code:
                    cleaned_reason = re.sub(r"^(?:sửa|đổi lại|thay đổi)\s*(?:lý do)?\s*[:\-]?\s*", "", msg, flags=re.IGNORECASE).strip() or None
                return RefundTurnExtraction(
                    action=RefundAction.EDIT,
                    order_code=order_code,
                    new_phone=new_phone,
                    reason=cleaned_reason,
                )
            if msg_lower in confirm_words or any(w in msg_lower for w in ["đồng ý", "xác nhận", "tạo phiếu", "gửi yêu cầu", "ok"]):
                return RefundTurnExtraction(action=RefundAction.CONFIRM)

        selected_idx = None
        if step == RefundStep.AWAIT_ORDER_CODE.value and not order_code:
            idx_match = re.fullmatch(r"(?:đơn\s*(?:số)?\s*)?(\d)", msg_lower)
            if idx_match:
                selected_idx = int(idx_match.group(1))
            elif "đầu tiên" in msg_lower:
                selected_idx = 1

        reason = None
        if step == RefundStep.AWAIT_REASON_AND_PHONE.value:
            remaining = msg
            if phone_match:
                remaining = remaining.replace(phone_match.group(0), " ")
            remaining = re.sub(
                r"\b(dùng số cũ|số cũ|giữ nguyên|đúng số|số trên|dùng số đó|ok|đồng ý|xác nhận|sđt|số điện thoại|liên hệ)\b",
                " ",
                remaining,
                flags=re.IGNORECASE,
            )
            remaining = re.sub(r"^[\s,.:;\-]+|[\s,.:;\-]+$", "", remaining)
            if len(remaining) >= 4:
                reason = remaining
            elif flow_state.get("reason") and not new_phone and use_suggested is None:
                if msg_lower in confirm_words:
                    use_suggested = True

        return RefundTurnExtraction(
            action=RefundAction.CONTINUE,
            order_code=order_code,
            selected_order_index=selected_idx,
            reason=reason,
            new_phone=new_phone,
            use_suggested_phone=use_suggested,
        )

    def _fallback_template_generator(self, user_message: str, context_payload: str) -> str:
        return (
            "*(Chế độ chạy chưa cấu hình `GEMINI_API_KEY` - Kết quả truy xuất từ pgvector/Hybrid Store)*\n\n"
            f"Các sản phẩm phù hợp với yêu cầu **\"{user_message}\"**:\n\n"
            f"{context_payload}"
        )


gemini_client = GeminiClient()
