import logging
from typing import Any, Dict, List, Optional
import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)


class SpringBootClient:
    """
    Async HTTP Client giao tiếp với Spring Boot Backend (http://localhost:8080/ptech).
    Hỗ trợ:
    - Lấy danh sách sản phẩm, biến thể, thông số kỹ thuật (Public Catalog)
    - Tra cứu đơn hàng của khách hoặc theo mã đơn (Forward Bearer JWT)
    - Thực thi hủy đơn (PENDING) hoặc đổi trả đơn (DELIVERED)
    """

    def __init__(self) -> None:
        self.settings = get_settings()
        self.base_url = self.settings.SPRING_BOOT_BASE_URL.rstrip("/")
        self.timeout = self.settings.SPRING_BOOT_TIMEOUT

    def _build_headers(self, access_token: Optional[str] = None) -> Dict[str, str]:
        headers = {"Content-Type": "application/json", "Accept": "application/json"}
        if access_token:
            clean_token = access_token.strip()
            if clean_token.lower().startswith("bearer "):
                headers["Authorization"] = clean_token
            else:
                headers["Authorization"] = f"Bearer {clean_token}"
        return headers

    async def get_all_products(self, access_token: Optional[str] = None) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/products"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.get(url, headers=self._build_headers(access_token))
                resp.raise_for_status()
                data = resp.json()
                return data.get("result", []) or []
        except Exception as exc:
            logger.warning("Cannot fetch products from Spring Boot (%s): %s", url, exc)
            return []

    async def get_product_by_id(self, product_id: str, access_token: Optional[str] = None) -> Optional[Dict[str, Any]]:
        url = f"{self.base_url}/products/{product_id}"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.get(url, headers=self._build_headers(access_token))
                if resp.status_code == 200:
                    return resp.json().get("result")
        except Exception as exc:
            logger.warning("Failed to get product %s from Spring Boot: %s", product_id, exc)
        return None

    async def get_my_orders(self, access_token: str) -> Dict[str, Any]:
        url = f"{self.base_url}/orders/my-orders"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.get(url, headers=self._build_headers(access_token))
                if resp.status_code == 200:
                    return {"ok": True, "orders": resp.json().get("result", [])}
                return {"ok": False, "status_code": resp.status_code, "error": resp.text}
        except Exception as exc:
            logger.error("Error calling get_my_orders: %s", exc)
            return {"ok": False, "error": str(exc)}

    async def get_order_by_code(self, order_code: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        url = f"{self.base_url}/orders/code/{order_code}"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.get(url, headers=self._build_headers(access_token))
                if resp.status_code == 200:
                    return {"ok": True, "order": resp.json().get("result")}
                return {"ok": False, "status_code": resp.status_code, "error": resp.text}
        except Exception as exc:
            logger.error("Error calling get_order_by_code(%s): %s", order_code, exc)
            return {"ok": False, "error": str(exc)}

    async def cancel_order(self, order_id: str, access_token: str) -> Dict[str, Any]:
        url = f"{self.base_url}/orders/{order_id}/cancel"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.patch(url, headers=self._build_headers(access_token))
                body = resp.json() if resp.content else {}
                if resp.status_code == 200:
                    return {"ok": True, "order": body.get("result")}
                return {
                    "ok": False,
                    "status_code": resp.status_code,
                    "message": body.get("message", "Không thể hủy đơn hàng"),
                }
        except Exception as exc:
            logger.error("Error cancelling order %s: %s", order_id, exc)
            return {"ok": False, "message": str(exc)}

    async def return_order(self, order_id: str, reason: Optional[str], access_token: str) -> Dict[str, Any]:
        url = f"{self.base_url}/orders/{order_id}/return"
        payload = {"reason": reason or "Khách hàng yêu cầu đổi trả qua Chatbot"}
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.patch(
                    url,
                    headers=self._build_headers(access_token),
                    json=payload,
                )
                body = resp.json() if resp.content else {}
                if resp.status_code == 200:
                    return {"ok": True, "order": body.get("result")}
                return {
                    "ok": False,
                    "status_code": resp.status_code,
                    "message": body.get("message", "Không thể thực hiện đổi trả đơn hàng"),
                }
        except Exception as exc:
            logger.error("Error returning order %s: %s", order_id, exc)
            return {"ok": False, "message": str(exc)}


spring_client = SpringBootClient()
