import json
import logging
import re
from typing import Any, Dict, List, Optional

from google import genai
from google.genai import types

from app.config import get_settings
from app.schemas.chat_schema import IntentType, RouterDecision

logger = logging.getLogger(__name__)


class GeminiClient:
    """
    Wrapper quản lý 2 cấu hình LLM Google Gemini cho MVP v1 (Gợi ý sản phẩm):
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
            return self._fallback_rule_router(user_message)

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
                return RouterDecision.model_validate_json(response.text)
        except Exception as exc:
            logger.error("Gemini router call failed, using fallback rule router: %s", exc)

        return self._fallback_rule_router(user_message)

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

        return self._fallback_template_generator(user_message, context_payload)

    def _fallback_rule_router(self, user_message: str) -> RouterDecision:
        msg_lower = user_message.lower()
        prod_keywords = [
            "laptop", "pc", "máy tính", "vga", "card", "rtx", "cpu", "ram", "ssd",
            "màn hình", "nguồn", "mainboard", "tư vấn", "gợi ý", "mua", "tầm giá",
            "triệu", "chơi game", "gaming", "văn phòng", "đồ họa", "lập trình", "code",
        ]
        if any(kw in msg_lower for kw in prod_keywords):
            brand = None
            for b in ["asus", "msi", "acer", "lenovo", "dell", "hp", "apple", "corsair", "gigabyte", "kingston"]:
                if b in msg_lower:
                    brand = b.upper() if b in ["asus", "msi", "hp"] else b.capitalize()
                    break

            max_price = None
            min_price = None
            price_match = re.search(r"(\d+)\s*(?:triệu|tr|m\b|củ)", msg_lower)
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

    def _fallback_template_generator(self, user_message: str, context_payload: str) -> str:
        return (
            "*(Chế độ chạy chưa cấu hình `GEMINI_API_KEY` - Kết quả truy xuất từ pgvector/Hybrid Store)*\n\n"
            f"Các sản phẩm phù hợp với yêu cầu **\"{user_message}\"**:\n\n"
            f"{context_payload}"
        )


gemini_client = GeminiClient()
