import json
import logging
import re
from typing import Any, Dict, List, Optional

from google import genai
from google.genai import types

from app.config import get_settings
from app.schemas.chat_schema import ActionType, IntentType, RouterDecision

logger = logging.getLogger(__name__)

ORDER_CODE_PATTERN = re.compile(r"\b(ORD-\d{8}-\d{6})\b", re.IGNORECASE)


class GeminiClient:
    """
    Wrapper quản lý 2 cấu hình LLM Google Gemini:
    - Router Model (nhanh, temperature=0.0, Structured JSON Output)
    - Generator Model (tổng hợp câu trả lời, bảng so sánh, tư vấn chuyên sâu)
    - Embedding Model (gemini-embedding-001, 768 chiều)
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
            self._client = genai.Client(api_key=self.settings.GEMINI_API_KEY.strip())
        return self._client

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
            logger.warning("Gemini embedding failed (falling back to keyword search): %s", exc)
        return None

    async def route_query(
        self,
        user_message: str,
        history: List[Dict[str, str]],
        recent_products: List[Dict[str, Any]],
        router_system_prompt: str,
    ) -> RouterDecision:
        """
        Tầng 1: Pre-check regex mã đơn hàng + Tầng 2: Gemini Structured Output Router.
        Nếu chưa cấu hình GEMINI_API_KEY, tự động fallback về Rule-based Router để test luồng.
        """
        extracted_order_match = ORDER_CODE_PATTERN.search(user_message)
        detected_order_code = extracted_order_match.group(1).upper() if extracted_order_match else None

        client = self._get_client()
        if not client:
            return self._Fallback_rule_router(user_message, recent_products, detected_order_code)

        history_str = "\n".join(
            [f"- {msg.get('role', 'user')}: {msg.get('content', '')}" for msg in history[-6:]]
        )
        recent_prod_names = [p.get("name", "") for p in recent_products[:5] if p.get("name")]

        prompt = (
            f"Lịch sử hội thoại gần đây:\n{history_str or '(Chưa có)'}\n\n"
            f"Các sản phẩm vừa gợi ý ở lượt trước: {json.dumps(recent_prod_names, ensure_ascii=False)}\n\n"
            f"Tin nhắn hiện tại của khách hàng: \"{user_message}\"\n"
        )
        if detected_order_code:
            prompt += f"\nLưu ý: Phát hiện mã đơn hàng trong tin nhắn: {detected_order_code}"

        try:
            response = await client.aio.models.generate_content(
                model=self.settings.GEMINI_ROUTER_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=router_system_prompt,
                    temperature=0.0,
                    response_mime_type="application/json",
                    response_schema=RouterDecision,
                ),
            )
            if response.text:
                decision = RouterDecision.model_validate_json(response.text)
                if detected_order_code and not decision.order_code:
                    decision.order_code = detected_order_code
                return decision
        except Exception as exc:
            logger.error("Gemini router call failed, using fallback rule router: %s", exc)

        return self._Fallback_rule_router(user_message, recent_products, detected_order_code)

    async def generate_answer(
        self,
        system_prompt: str,
        user_message: str,
        context_payload: str,
        history: List[Dict[str, str]],
    ) -> str:
        """
        Sử dụng GEMINI_GENERATOR_MODEL để tổng hợp câu trả lời cuối cùng từ dữ liệu thực tế.
        """
        client = self._get_client()
        if not client:
            return self._Fallback_template_generator(user_message, context_payload)

        history_str = "\n".join(
            [f"{msg.get('role', 'user').upper()}: {msg.get('content', '')}" for msg in history[-6:]]
        )
        full_prompt = (
            f"=== LỊCH SỬ HỘI THOẠI GẦN ĐÂY ===\n{history_str or '(Mới bắt đầu)'}\n\n"
            f"=== DỮ LIỆU THỰC TẾ TỪ HỆ THỐNG PTECHSTORE ===\n{context_payload}\n\n"
            f"=== YÊU CẦU CỦA KHÁCH HÀNG ===\n{user_message}\n\n"
            "Hãy trả lời khách hàng bằng tiếng Việt rõ ràng, chính xác, trình bày đẹp (dùng bảng Markdown nếu là so sánh sản phẩm). "
            "Tuyệt đối chỉ dựa trên dữ liệu hệ thống cung cấp ở trên, không tự bịa giá hoặc thông số."
        )

        try:
            response = await client.aio.models.generate_content(
                model=self.settings.GEMINI_GENERATOR_MODEL,
                contents=full_prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=0.25,
                ),
            )
            if response.text:
                return response.text.strip()
        except Exception as exc:
            logger.error("Gemini generator call failed: %s", exc)

        return self._Fallback_template_generator(user_message, context_payload)

    def _Fallback_rule_router(
        self,
        user_message: str,
        recent_products: List[Dict[str, Any]],
        detected_order_code: Optional[str],
    ) -> RouterDecision:
        msg_lower = user_message.lower()

        # 1. Kiểm tra Đổi trả / Hủy đơn / Bảo hành
        return_keywords = ["đổi trả", "trả hàng", "hoàn tiền", "hủy đơn", "huỷ đơn", "bảo hành", "lỗi", "chính sách đổi"]
        if any(kw in msg_lower for kw in return_keywords):
            action = ActionType.POLICY_INQUIRY
            if "hủy" in msg_lower or "huỷ" in msg_lower:
                action = ActionType.CANCEL_ORDER
            elif "đổi trả" in msg_lower or "trả hàng" in msg_lower:
                action = ActionType.RETURN_ORDER
            confirm = any(w in msg_lower for w in ["xác nhận", "đồng ý", "hủy giúp", "huỷ giúp", "đổi trả đơn"])
            return RouterDecision(
                intent=IntentType.RETURN_CANCEL,
                order_code=detected_order_code,
                action_type=action,
                return_reason=user_message if action == ActionType.RETURN_ORDER else None,
                confirm_action=confirm,
                semantic_query=user_message,
            )

        # 2. Kiểm tra Tra cứu đơn hàng
        order_keywords = ["đơn hàng", "mã đơn", "kiểm tra đơn", "giao đến đâu", "vận chuyển", "tracking"]
        if detected_order_code or any(kw in msg_lower for kw in order_keywords):
            return RouterDecision(
                intent=IntentType.ORDER_TRACKING,
                order_code=detected_order_code,
            )

        # 3. Kiểm tra So sánh sản phẩm
        compare_keywords = ["so sánh", "khác nhau", "hơn", "vs", "chọn con nào", "chọn mẫu nào"]
        if any(kw in msg_lower for kw in compare_keywords):
            use_ctx = any(w in msg_lower for w in ["vừa gợi ý", "2 mẫu", "hai mẫu", "ở trên", "2 con"])
            parts = re.split(r"\b(?:so sánh|với|và|vs)\b", user_message, flags=re.IGNORECASE)
            names = [p.strip(" ,.?!") for p in parts if len(p.strip(" ,.?!")) > 2]
            return RouterDecision(
                intent=IntentType.COMPARE_PRODUCT,
                product_names=names[:3] if not use_ctx else [],
                use_context_products=use_ctx or len(names) < 2,
                semantic_query=user_message,
            )

        # 4. Kiểm tra Gợi ý sản phẩm
        prod_keywords = [
            "laptop", "pc", "máy tính", "vga", "card", "rtx", "cpu", "ram", "ssd",
            "màn hình", "nguồn", "mainboard", "tư vấn", "gợi ý", "mua", "tầm giá", "triệu"
        ]
        if any(kw in msg_lower for kw in prod_keywords):
            brand = None
            for b in ["asus", "msi", "acer", "lenovo", "dell", "hp", "apple", "corsair", "gigabyte", "kingston"]:
                if b in msg_lower:
                    brand = b.upper() if b in ["asus", "msi", "hp"] else b.capitalize()
                    break

            max_price = None
            min_price = None
            price_match = re.search(r"(\d+)\s*(?:triệu|tr|m\b)", msg_lower)
            if price_match:
                val = float(price_match.group(1)) * 1_000_000
                if "dưới" in msg_lower or "tối đa" in msg_lower:
                    max_price = val
                elif "trên" in msg_lower or "từ" in msg_lower:
                    min_price = val
                else:
                    min_price = val * 0.8
                    max_price = val * 1.2

            return RouterDecision(
                intent=IntentType.RECOMMEND_PRODUCT,
                semantic_query=user_message,
                brand=brand,
                min_price=min_price,
                max_price=max_price,
            )

        return RouterDecision(intent=IntentType.CHITCHAT, semantic_query=user_message)

    def _Fallback_template_generator(self, user_message: str, context_payload: str) -> str:
        return (
            "*(Chế độ chạy không có `GEMINI_API_KEY` - Dữ liệu trích xuất trực tiếp từ hệ thống)*\n\n"
            f"Dưới đây là thông tin từ hệ thống PTechStore cho yêu cầu **\"{user_message}\"**:\n\n"
            f"{context_payload}"
        )


gemini_client = GeminiClient()
