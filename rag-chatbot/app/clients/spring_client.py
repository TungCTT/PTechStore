import logging
from typing import Any, Dict, List, Optional
import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)


class SpringBootClient:
    """
    Async HTTP Client giao tiếp với Spring Boot Backend (http://localhost:8080/ptech)
    để lấy danh mục sản phẩm, biến thể, giá khuyến mãi và thông số kỹ thuật.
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


spring_client = SpringBootClient()
