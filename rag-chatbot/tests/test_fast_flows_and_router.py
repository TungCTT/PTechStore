import asyncio
import json
import logging
from pathlib import Path
import sys
import tempfile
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
from app.agent.tools import handle_recommend_products  # noqa: E402
from app.clients.gemini_client import gemini_client  # noqa: E402
from app.clients.pgvector_client import PgVectorProductStore, _resolve_category_filter  # noqa: E402
from app.logging_config import _clear_handlers, log_routing_event, mask_pii, request_id_ctx, setup_logging  # noqa: E402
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

    def test_accepts_in_domain_query_with_minor_oov_within_threshold(self):
        router = self._make_ready_router()
        # 6 content tokens, 1 unknown token ("voucher") -> oov_ratio = 1/6 = 0.167 <= 0.35 -> still accepted
        router._run_onnx = lambda msg, toks: ([-4.0, -4.0, 4.2, -4.0, -4.0], [1.0, 0.0, 0.0])  # type: ignore
        dec = router.route("cho tôi xem khuyến mãi voucher hạng thành viên")
        self.assertTrue(dec.accepted)
        self.assertEqual(dec.intent, "promotion_info")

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


class TestLivePhoBERTOnnxRouter(unittest.TestCase):
    def test_phobert_onnx_loads_and_routes_five_intents_plus_ood(self):
        phobert_onnx = RAG_ROOT / "artifacts" / "intent_router" / "phobert" / "model.onnx"
        if not phobert_onnx.exists():
            self.skipTest("PhoBERT ONNX artifact not present")
        try:
            import numpy  # noqa: F401
            import onnxruntime  # noqa: F401
            import transformers  # noqa: F401
        except ImportError:
            self.skipTest("ONNX/transformers runtime dependencies not installed")

        router = LocalIntentRouter()
        router.settings.LOCAL_INTENT_ROUTER_ENABLED = True
        router.settings.LOCAL_INTENT_MODEL_TYPE = "phobert"
        loaded = router.load()
        self.assertTrue(loaded, f"Failed to load PhoBERT router: {router._load_error}")

        expected_accept = [
            ("xin chào shop", "short_chitchat"),
            ("tôi muốn hoàn tiền đơn hàng", "refund_request"),
            ("shop đang có khuyến mãi gì không", "promotion_info"),
            ("hạng thành viên của tôi là gì", "member_tier_info"),
            ("chính sách đổi trả của shop thế nào", "shop_policy"),
        ]
        for msg, expected_intent in expected_accept:
            dec = router.route(msg)
            self.assertTrue(dec.accepted, f"Expected accept for '{msg}', got reason={dec.fallback_reason}, scores={dec.scores}")
            self.assertEqual(dec.intent, expected_intent, f"Wrong intent for '{msg}': {dec.intent}")

        # Refund with reason cue must fall back to LLM to extract initial_reason
        dec_reason = router.route("tôi muốn hoàn tiền vì máy bị lỗi màn hình")
        self.assertFalse(dec_reason.accepted)
        self.assertIn(dec_reason.fallback_reason, ("low_confidence_ood", "refund_has_reason_slot"))

        # Product recommendation (untrained OOD) must fall back to LLM
        dec_ood = router.route("tư vấn laptop gaming asus rtx 4060 dưới 25 triệu")
        self.assertFalse(dec_ood.accepted)


class TestLoggingAndObservability(unittest.IsolatedAsyncioTestCase):
    def test_mask_pii_redacts_phone_and_bearer_keep_order_code(self):
        raw = "Bearer eyJhbGciOiJIUzUxMiJ9.abc.xyz gọi số 0912-345-678 hoặc +84 987654321 đơn ORD-20261130-123456"
        masked = mask_pii(raw)
        self.assertNotIn("eyJhbGciOiJIUzUxMiJ9", masked)
        self.assertNotIn("0912-345-678", masked)
        self.assertNotIn("987654321", masked)
        self.assertIn("Bearer ***", masked)
        self.assertIn("***PHONE***", masked)
        self.assertIn("ORD-20261130-123456", masked)

    def test_setup_logging_writes_app_log_and_jsonl_with_request_id(self):
        from app.config import get_settings

        with tempfile.TemporaryDirectory() as tmpdir:
            settings = get_settings()
            orig_dir = settings.LOG_DIR
            orig_to_file = settings.LOG_TO_FILE
            orig_event = settings.ROUTING_EVENT_LOG_ENABLED
            token = request_id_ctx.set("req12345")
            try:
                settings.LOG_DIR = tmpdir
                settings.LOG_TO_FILE = True
                settings.ROUTING_EVENT_LOG_ENABLED = True
                setup_logging()

                logging.getLogger("test.logger").info("hello log file")
                log_routing_event({"intent": "shop_policy", "routed_by": "local_dl", "llm_calls": 0})

                # Flush & close handlers before reading/removing tempdir on Windows
                _clear_handlers(logging.getLogger())
                _clear_handlers(logging.getLogger("ptech.routing_events"))

                app_log = (Path(tmpdir) / "rag-chatbot.log").read_text(encoding="utf-8")
                self.assertIn("req=req12345", app_log)
                self.assertIn("hello log file", app_log)

                jsonl_lines = (Path(tmpdir) / "routing_events.jsonl").read_text(encoding="utf-8").strip().splitlines()
                self.assertEqual(len(jsonl_lines), 1)
                parsed = json.loads(jsonl_lines[0])
                self.assertEqual(parsed["request_id"], "req12345")
                self.assertEqual(parsed["intent"], "shop_policy")
                self.assertEqual(parsed["llm_calls"], 0)
            finally:
                request_id_ctx.reset(token)
                settings.LOG_DIR = orig_dir
                settings.LOG_TO_FILE = orig_to_file
                settings.ROUTING_EVENT_LOG_ENABLED = orig_event
                _clear_handlers(logging.getLogger())
                _clear_handlers(logging.getLogger("ptech.routing_events"))

    async def test_orchestrator_emits_routing_events_with_masked_message(self):
        orch = ChatOrchestrator()
        fake_session = {"messages": [], "recent_products": [], "refund_flow": None}
        from app.agent.local_intent_router import LocalRouteDecision

        local_accept = LocalRouteDecision(
            accepted=True,
            intent="short_chitchat",
            confidence=0.99,
            scores={"short_chitchat": 0.99},
            model_type="phobert",
            latency_ms=42.5,
        )
        captured_events = []

        with (
            patch("app.agent.orchestrator.redis_store.get_session", new=AsyncMock(return_value=fake_session)),
            patch("app.agent.orchestrator.redis_store.save_turn", new=AsyncMock()),
            patch("app.agent.orchestrator.local_intent_router.route", return_value=local_accept),
            patch("app.agent.orchestrator.log_routing_event", side_effect=captured_events.append),
        ):
            await orch.process_chat(ChatRequest(message="xin chào 0912345678", session_id="s-log"))

        self.assertEqual(len(captured_events), 1)
        self.assertEqual(captured_events[0]["routed_by"], "local_dl")
        self.assertEqual(captured_events[0]["llm_calls"], 0)
        self.assertEqual(captured_events[0]["intent"], "short_chitchat")
        self.assertNotIn("0912345678", captured_events[0]["message"])
        self.assertIn("***PHONE***", captured_events[0]["message"])


class TestRagPriceAndCategoryFixes(unittest.IsolatedAsyncioTestCase):
    def test_category_alias_resolution_separates_cpu_from_cooler_and_monitor(self):
        cpu_slug, _ = _resolve_category_filter("CPU")
        cooler_slug, _ = _resolve_category_filter("Tản nhiệt CPU")
        monitor_slug, _ = _resolve_category_filter("Màn hình")
        self.assertEqual(cpu_slug, "cpu")
        self.assertEqual(cooler_slug, "tan-nhiet-cpu")
        self.assertEqual(monitor_slug, "man-hinh")

    def test_fallback_rule_router_parses_do_lai_as_max_price_only(self):
        dec = gemini_client._fallback_rule_router("Tôi muốn mua cpu tầm 15 triệu đổ lại")
        self.assertEqual(dec.intent, IntentType.RECOMMEND_PRODUCT)
        self.assertEqual(dec.max_price, 15_000_000.0)
        self.assertIsNone(dec.min_price)

    def test_gemini_thinking_config_defaults_to_zero(self):
        tc = gemini_client._thinking_config()
        self.assertIsNotNone(tc)
        self.assertEqual(tc.thinking_budget, 0)

    async def test_strict_category_never_returns_monitor_for_cpu_and_relaxes_price(self):
        store = PgVectorProductStore()
        store._pg_ready = False
        store._memory_products = {
            "mon-1": {
                "product_id": "mon-1",
                "name": "Màn hình ASUS ProArt 27",
                "brand": "ASUS",
                "category": "Màn hình",
                "category_slug": "man-hinh",
                "min_price": 13_000_000,
                "max_price": 13_000_000,
                "in_stock": True,
                "total_stock": 5,
                "embedding_text": "Màn hình đồ họa chuẩn màu",
                "specs_flat": {},
                "variants": [],
            },
            "cpu-1": {
                "product_id": "cpu-1",
                "name": "CPU Intel Core i7-14700K",
                "brand": "Intel",
                "category": "CPU",
                "category_slug": "cpu",
                "min_price": 9_441_000,
                "max_price": 9_441_000,
                "in_stock": True,
                "total_stock": 10,
                "embedding_text": "CPU Intel Core i7-14700K đồ họa",
                "specs_flat": {},
                "variants": [],
            },
        }

        # Narrow range 12M-15M for CPU must NOT return the 13M Monitor
        narrow_hits = store._memory_search_products(
            query_text="cpu đồ họa",
            query_vector=None,
            brand=None,
            category="CPU",
            min_price=12_000_000,
            max_price=15_000_000,
            only_in_stock=True,
            strict_category=True,
            top_k=4,
        )
        self.assertEqual(narrow_hits, [])

        # Progressive relaxation in handle_recommend_products keeps category="CPU" and returns CPU
        dec = RouterDecision(
            intent=IntentType.RECOMMEND_PRODUCT,
            semantic_query="cpu đồ họa",
            category="CPU",
            min_price=12_000_000,
            max_price=15_000_000,
        )
        with (
            patch("app.agent.tools.pgvector_store", store),
            patch("app.agent.tools.gemini_client.embed_text", new=AsyncMock(return_value=None)),
        ):
            cards, ctx = await handle_recommend_products(dec, "mua cpu")

        self.assertEqual(len(cards), 1)
        self.assertEqual(cards[0].product_id, "cpu-1")
        self.assertIn("CPU Intel Core i7-14700K", ctx)


if __name__ == "__main__":
    unittest.main()
