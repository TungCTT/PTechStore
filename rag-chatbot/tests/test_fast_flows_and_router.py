import asyncio
from pathlib import Path
import sys
import unittest
from unittest.mock import AsyncMock, patch

RAG_ROOT = Path(__file__).resolve().parents[1]
if str(RAG_ROOT) not in sys.path:
    sys.path.insert(0, str(RAG_ROOT))

from app.agent.fast_flows import (  # noqa: E402
    handle_member_tier_info,
    handle_promotion_info,
    handle_shop_policy,
    handle_short_chitchat,
)
from app.agent.local_intent_router import FAST_PATH_LABELS, LocalIntentRouter  # noqa: E402
from app.agent.orchestrator import ChatOrchestrator  # noqa: E402
from app.schemas.chat_schema import ChatRequest, IntentType, RouterDecision  # noqa: E402


class TestFastFlows(unittest.IsolatedAsyncioTestCase):
    async def test_short_chitchat_and_shop_policy(self):
        chitchat = handle_short_chitchat()
        self.assertIn("PTechStore", chitchat)
        self.assertIn("Khuyến mãi", chitchat)

        policy = handle_shop_policy()
        self.assertIn("7 ngày", policy)
        self.assertIn("VNPAY", policy)
        self.assertIn("15 phút", policy)

    async def test_promotion_info_formats_promotions_and_vouchers(self):
        mock_promos = [
            {
                "name": "Sale Tựu Trường",
                "startDate": "2026-11-01",
                "endDate": "2026-11-30",
                "description": "Giảm sâu laptop sinh viên",
                "items": [
                    {
                        "productName": "Lenovo LOQ 15",
                        "originalPrice": 21990000,
                        "discountedPrice": 19890000,
                    }
                ],
            }
        ]
        mock_vouchers = [
            {
                "code": "PTECH500",
                "type": "FIXED",
                "value": 500000,
                "minOrderValue": 10000000,
                "endDate": "2026-12-31",
            }
        ]
        with (
            patch("app.agent.fast_flows.spring_client.get_active_promotions", new=AsyncMock(return_value=(200, mock_promos))),
            patch("app.agent.fast_flows.spring_client.get_available_vouchers", new=AsyncMock(return_value=(200, mock_vouchers))),
        ):
            ans = await handle_promotion_info()

        self.assertIn("Sale Tựu Trường", ans)
        self.assertIn("Lenovo LOQ 15", ans)
        self.assertIn("PTECH500", ans)

    async def test_member_tier_info_logged_in_guest_and_expired(self):
        my_tier_payload = {
            "tierName": "Gold",
            "points": 2500,
            "discountRate": 5,
            "nextTierName": "Platinum",
            "pointsToNextTier": 2500,
        }
        with patch("app.agent.fast_flows.spring_client.get_my_tier", new=AsyncMock(return_value=(200, my_tier_payload))):
            ans = await handle_member_tier_info("Bearer valid-jwt")
        self.assertIn("Hạng Vàng (Gold)", ans)
        self.assertIn("2,500 điểm", ans)
        self.assertIn("5%", ans)
        self.assertIn("Platinum", ans)

        with patch("app.agent.fast_flows.spring_client.get_all_tiers", new=AsyncMock(return_value=(200, []))):
            guest_ans = await handle_member_tier_info(None)
        self.assertIn("chưa đăng nhập", guest_ans)
        self.assertIn("Hạng Bạch Kim (Platinum)", guest_ans)

        with (
            patch("app.agent.fast_flows.spring_client.get_my_tier", new=AsyncMock(return_value=(401, "Unauthorized"))),
            patch("app.agent.fast_flows.spring_client.get_all_tiers", new=AsyncMock(return_value=(200, []))),
        ):
            expired_ans = await handle_member_tier_info("Bearer expired")
        self.assertIn("hết hạn", expired_ans)


class TestLocalIntentRouterOODGates(unittest.TestCase):
    def _make_ready_router(self) -> LocalIntentRouter:
        router = LocalIntentRouter()
        router._loaded = True
        router._session = object()
        router._model_type = "bilstm"
        router._labels = list(FAST_PATH_LABELS)
        router._temperature = 1.0
        router._vocab = {
            "<PAD>": 0,
            "<UNK>": 1,
            "xin": 2,
            "chào": 3,
            "shop": 4,
            "khuyến": 5,
            "mãi": 6,
            "hạng": 7,
            "thành": 8,
            "viên": 9,
            "chính": 10,
            "sách": 11,
            "hoàn": 12,
            "tiền": 13,
            "tôi": 14,
            "muốn": 15,
            "đơn": 16,
            "__order_code__": 17,
        }
        router._centroids = {
            "promotion_info": [1.0, 0.0, 0.0],
            "short_chitchat": [0.0, 1.0, 0.0],
            "refund_request": [0.0, 0.0, 1.0],
        }
        router._centroid_thresholds = {
            "promotion_info": 0.30,
            "short_chitchat": 0.30,
            "refund_request": 0.30,
        }
        return router

    def test_accepts_clean_in_domain_query(self):
        router = self._make_ready_router()
        # logits high only on promotion_info (idx 2), embedding aligned with centroid
        router._run_onnx = lambda msg, toks: ([-4.0, -4.0, 4.5, -4.0, -4.0], [1.0, 0.0, 0.0])  # type: ignore
        dec = router.route("shop có khuyến mãi gì")
        self.assertTrue(dec.accepted)
        self.assertEqual(dec.intent, "promotion_info")
        self.assertGreater(dec.confidence, 0.95)

    def test_rejects_long_message(self):
        router = self._make_ready_router()
        long_msg = " ".join(["xin"] * 25)
        dec = router.route(long_msg)
        self.assertFalse(dec.accepted)
        self.assertEqual(dec.fallback_reason, "message_too_long")

    def test_rejects_oov_unseen_words(self):
        router = self._make_ready_router()
        # "laptop", "asus", "rtx", "4060" are outside vocab -> OOV gate triggers
        dec = router.route("tìm laptop asus rtx 4060")
        self.assertFalse(dec.accepted)
        self.assertEqual(dec.fallback_reason, "oov_content_unseen")

    def test_rejects_low_confidence_ood(self):
        router = self._make_ready_router()
        router._run_onnx = lambda msg, toks: ([-2.0, -2.0, 0.2, -2.0, -2.0], [1.0, 0.0, 0.0])  # type: ignore
        dec = router.route("khuyến mãi")
        self.assertFalse(dec.accepted)
        self.assertEqual(dec.fallback_reason, "low_confidence_ood")

    def test_rejects_multi_intent_ambiguity(self):
        router = self._make_ready_router()
        router._run_onnx = lambda msg, toks: ([-3.0, -3.0, 4.0, 0.5, -3.0], [1.0, 0.0, 0.0])  # type: ignore
        dec = router.route("khuyến mãi hạng thành viên")
        self.assertFalse(dec.accepted)
        self.assertEqual(dec.fallback_reason, "ambiguous_multi_intent")

    def test_rejects_centroid_ood_distance(self):
        router = self._make_ready_router()
        # Confident logit, but embedding orthogonal to promotion_info centroid [1,0,0]
        router._run_onnx = lambda msg, toks: ([-4.0, -4.0, 4.0, -4.0, -4.0], [0.0, 0.0, 1.0])  # type: ignore
        dec = router.route("khuyến mãi")
        self.assertFalse(dec.accepted)
        self.assertEqual(dec.fallback_reason, "centroid_ood_distance")

    def test_rejects_refund_with_reason_cue_for_llm_slot_extraction(self):
        router = self._make_ready_router()
        router._vocab["lỗi"] = 18
        router._vocab["vì"] = 19
        router._run_onnx = lambda msg, toks: ([-4.0, 4.0, -4.0, -4.0, -4.0], [0.0, 0.0, 1.0])  # type: ignore
        dec = router.route("hoàn tiền vì lỗi")
        self.assertFalse(dec.accepted)
        self.assertEqual(dec.fallback_reason, "refund_has_reason_slot")


class TestOrchestratorIntegration(unittest.IsolatedAsyncioTestCase):
    async def test_local_dl_fast_path_skips_llm(self):
        orch = ChatOrchestrator()
        fake_session = {"messages": [], "recent_products": [], "refund_flow": None}
        mock_route_query = AsyncMock()
        mock_generate = AsyncMock()

        from app.agent.local_intent_router import LocalRouteDecision

        local_accept = LocalRouteDecision(
            accepted=True,
            intent="shop_policy",
            confidence=0.98,
            scores={"shop_policy": 0.98},
            model_type="bilstm",
            latency_ms=2.1,
        )

        with (
            patch("app.agent.orchestrator.redis_store.get_session", new=AsyncMock(return_value=fake_session)),
            patch("app.agent.orchestrator.redis_store.save_turn", new=AsyncMock()),
            patch("app.agent.orchestrator.local_intent_router.route", return_value=local_accept),
            patch("app.agent.orchestrator.gemini_client.route_query", new=mock_route_query),
            patch("app.agent.orchestrator.gemini_client.generate_answer", new=mock_generate),
        ):
            resp = await orch.process_chat(ChatRequest(message="chính sách đổi trả sao shop", session_id="s1"))

        mock_route_query.assert_not_called()
        mock_generate.assert_not_called()
        self.assertEqual(resp.intent, IntentType.SHOP_POLICY)
        self.assertEqual(resp.router_metadata["routed_by"], "local_dl")
        self.assertIn("7 ngày", resp.answer)

    async def test_ood_falls_back_to_llm_router(self):
        orch = ChatOrchestrator()
        fake_session = {"messages": [], "recent_products": [], "refund_flow": None}
        from app.agent.local_intent_router import LocalRouteDecision

        local_reject = LocalRouteDecision(
            accepted=False,
            fallback_reason="oov_content_unseen",
            model_type="bilstm",
            latency_ms=0.5,
        )
        llm_decision = RouterDecision(
            intent=IntentType.RECOMMEND_PRODUCT,
            semantic_query="laptop gaming rtx 4050 duoi 25 trieu",
            max_price=25000000,
        )

        with (
            patch("app.agent.orchestrator.redis_store.get_session", new=AsyncMock(return_value=fake_session)),
            patch("app.agent.orchestrator.redis_store.save_turn", new=AsyncMock()),
            patch("app.agent.orchestrator.local_intent_router.route", return_value=local_reject),
            patch("app.agent.orchestrator.gemini_client.route_query", new=AsyncMock(return_value=llm_decision)),
            patch("app.agent.orchestrator.handle_recommend_products", new=AsyncMock(return_value=([], "[]"))),
            patch("app.agent.orchestrator.gemini_client.generate_answer", new=AsyncMock(return_value="Gợi ý Lenovo LOQ")),
        ):
            resp = await orch.process_chat(ChatRequest(message="tư vấn laptop rtx 4050 dưới 25tr", session_id="s2"))

        self.assertEqual(resp.intent, IntentType.RECOMMEND_PRODUCT)
        self.assertEqual(resp.router_metadata["routed_by"], "llm_fallback")
        self.assertEqual(resp.router_metadata["local_router_trace"]["fallback_reason"], "oov_content_unseen")
        self.assertEqual(resp.answer, "Gợi ý Lenovo LOQ")


if __name__ == "__main__":
    unittest.main()
