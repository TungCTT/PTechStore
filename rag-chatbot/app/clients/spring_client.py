import logging
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote
import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)


class SpringBootClient:
    """
    Async HTTP Client giao tiếp với Spring Boot Backend (http://localhost:8080/ptech)
    cho cả danh mục sản phẩm và các thao tác đơn hàng / yêu cầu hoàn tiền của khách hàng.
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

    async def _request(
        self,
        method: str,
        path: str,
        access_token: Optional[str] = None,
        json_body: Optional[Dict[str, Any]] = None,
    ) -> Tuple[int, Any]:
        url = f"{self.base_url}{path}"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.request(
                    method=method,
                    url=url,
                    headers=self._build_headers(access_token),
                    json=json_body,
                )
            try:
                payload = resp.json()
            except Exception:
                payload = None

            if 200 <= resp.status_code < 300:
                if isinstance(payload, dict) and "result" in payload:
                    return resp.status_code, payload.get("result")
                return resp.status_code, payload

            err_msg = None
            if isinstance(payload, dict):
                err_msg = payload.get("message") or payload.get("error")
            return resp.status_code, err_msg or resp.text or f"HTTP {resp.status_code}"
        except Exception as exc:
            logger.warning("Spring Boot %s %s failed: %s", method, url, exc)
            return 503, str(exc)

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

    async def get_my_orders(self, access_token: str) -> Tuple[int, Any]:
        return await self._request("GET", "/orders/my-orders", access_token=access_token)

    async def get_admin_products(self, access_token: str) -> Tuple[int, Any]:
        return await self._request("GET", "/products/admin", access_token=access_token)

    async def check_refund_eligibility(self, order_code: str, access_token: str) -> Tuple[int, Any]:
        encoded_code = quote(order_code.strip(), safe="")
        return await self._request(
            "GET",
            f"/refund-requests/eligibility/{encoded_code}",
            access_token=access_token,
        )

    async def create_refund_request(
        self,
        order_code: str,
        reason: str,
        contact_phone: str,
        access_token: str,
    ) -> Tuple[int, Any]:
        return await self._request(
            "POST",
            "/refund-requests",
            access_token=access_token,
            json_body={
                "orderCode": order_code.strip(),
                "reason": reason.strip(),
                "contactPhone": contact_phone.strip(),
            },
        )

    async def get_my_refund_requests(self, access_token: str) -> Tuple[int, Any]:
        return await self._request("GET", "/refund-requests/my-requests", access_token=access_token)

    async def get_active_promotions(self) -> Tuple[int, Any]:
        return await self._request("GET", "/promotions/active")

    async def get_available_vouchers(self) -> Tuple[int, Any]:
        return await self._request("GET", "/vouchers/available")

    async def get_my_tier(self, access_token: str) -> Tuple[int, Any]:
        return await self._request("GET", "/user-tiers/my-tier", access_token=access_token)

    async def get_all_tiers(self, access_token: Optional[str] = None) -> Tuple[int, Any]:
        return await self._request("GET", "/tiers", access_token=access_token)


spring_client = SpringBootClient()
