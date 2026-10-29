import json
import logging
from typing import Any, Dict, List, Optional
import redis.asyncio as aioredis

from app.config import get_settings

logger = logging.getLogger(__name__)


class RedisSessionStore:
    """
    Quản lý Lịch sử hội thoại (Conversation Memory) và Ngữ cảnh phiên (Session Context) trên Redis.
    Tự động fallback sang In-Memory Dictionary nếu Redis chưa bật.
    """

    def __init__(self) -> None:
        self.settings = get_settings()
        self._redis: Optional[aioredis.Redis] = None
        self._memory_sessions: Dict[str, Dict[str, Any]] = {}

    def _get_redis(self) -> aioredis.Redis:
        if self._redis is None:
            self._redis = aioredis.from_url(
                self.settings.REDIS_URL,
                decode_responses=True,
                socket_connect_timeout=2,
            )
        return self._redis

    async def _is_redis_up(self) -> bool:
        try:
            r = self._get_redis()
            return bool(await r.ping())
        except Exception:
            return False

    async def get_session(self, session_id: str) -> Dict[str, Any]:
        key = f"ptech:chat:session:{session_id}"
        if await self._is_redis_up():
            try:
                raw = await self._get_redis().get(key)
                if raw:
                    return json.loads(raw)
            except Exception as exc:
                logger.warning("Redis read failed, using memory session: %s", exc)

        return self._memory_sessions.get(
            session_id,
            {
                "messages": [],
                "recent_products": [],
                "last_order_code": None,
            },
        )

    async def save_turn(
        self,
        session_id: str,
        user_message: str,
        bot_answer: str,
        recommended_products: Optional[List[Dict[str, Any]]] = None,
        order_code: Optional[str] = None,
    ) -> None:
        session = await self.get_session(session_id)
        messages: List[Dict[str, str]] = session.get("messages", [])
        messages.append({"role": "user", "content": user_message})
        messages.append({"role": "assistant", "content": bot_answer})

        max_msgs = self.settings.MAX_HISTORY_MESSAGES
        session["messages"] = messages[-max_msgs:]

        if recommended_products:
            session["recent_products"] = recommended_products[:5]
        if order_code:
            session["last_order_code"] = order_code

        self._memory_sessions[session_id] = session

        key = f"ptech:chat:session:{session_id}"
        if await self._is_redis_up():
            try:
                await self._get_redis().setex(
                    key,
                    self.settings.SESSION_TTL_SECONDS,
                    json.dumps(session, ensure_ascii=False),
                )
            except Exception as exc:
                logger.warning("Redis write failed: %s", exc)

    async def clear_session(self, session_id: str) -> None:
        self._memory_sessions.pop(session_id, None)
        key = f"ptech:chat:session:{session_id}"
        if await self._is_redis_up():
            try:
                await self._get_redis().delete(key)
            except Exception:
                pass

    async def close(self) -> None:
        if self._redis is not None:
            await self._redis.aclose()


redis_store = RedisSessionStore()
