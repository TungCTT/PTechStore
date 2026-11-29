import json
import logging
import time
from typing import Any, Dict, List, Tuple

from app.clients.gemini_client import gemini_client
from app.clients.pgvector_client import pgvector_store
from app.schemas.chat_schema import ProductCard, RouterDecision, VariantSummary

logger = logging.getLogger(__name__)


def doc_to_product_card(doc: Dict[str, Any]) -> ProductCard:
    raw_variants = doc.get("variants") or []
    if isinstance(raw_variants, str):
        raw_variants = json.loads(raw_variants)

    raw_specs = doc.get("specs_flat") or {}
    if isinstance(raw_specs, str):
        raw_specs = json.loads(raw_specs)

    variants = [
        VariantSummary(
            variant_id=str(v.get("variant_id", "")),
            sku=v.get("sku", ""),
            price=float(v.get("price", 0)),
            discounted_price=float(v.get("discounted_price", v.get("price", 0))),
            stock=int(v.get("stock", 0)),
            image_url=v.get("image_url"),
            attributes=v.get("attributes") or {},
        )
        for v in raw_variants
    ]
    return ProductCard(
        product_id=str(doc.get("product_id", "")),
        name=doc.get("name", ""),
        description=doc.get("description"),
        brand=doc.get("brand", ""),
        category=doc.get("category", ""),
        min_price=float(doc.get("min_price", 0)),
        max_price=float(doc.get("max_price", 0)),
        in_stock=bool(doc.get("in_stock", True)),
        total_stock=int(doc.get("total_stock", 0)),
        image_url=doc.get("image_url"),
        specs_flat=raw_specs,
        variants=variants,
    )


async def handle_recommend_products(
    decision: RouterDecision,
    user_message: str,
) -> Tuple[List[ProductCard], str]:
    t0 = time.perf_counter()
    query_text = decision.semantic_query or user_message
    query_vector = await gemini_client.embed_text(query_text, task_type="RETRIEVAL_QUERY")

    docs = await pgvector_store.hybrid_search_products(
        query_text=query_text,
        query_vector=query_vector,
        brand=decision.brand,
        category=decision.category,
        min_price=decision.min_price,
        max_price=decision.max_price,
        only_in_stock=True,
        strict_category=True,
        top_k=4,
    )

    relaxed_filter = False
    relaxed_filter_note = ""
    if not docs and (decision.min_price is not None or decision.max_price is not None or decision.brand):
        relaxed_filter = True
        docs = await pgvector_store.hybrid_search_products(
            query_text=query_text,
            query_vector=query_vector,
            brand=None,
            category=decision.category,
            min_price=None,
            max_price=None,
            only_in_stock=True,
            strict_category=True,
            top_k=4,
        )
        if docs:
            relaxed_filter_note = (
                "(Lưu ý: Không có sản phẩm khớp 100% bộ lọc giá/hãng hẹp của khách, "
                "đây là các sản phẩm gần nhất cùng danh mục hiện đang còn hàng tại PTechStore).\n"
            )

    duration_ms = (time.perf_counter() - t0) * 1000.0
    logger.info(
        "RAG search | brand=%s | category=%s | price=[%s..%s] | hits=%d | relaxed=%s | duration_ms=%.1f",
        decision.brand,
        decision.category,
        decision.min_price,
        decision.max_price,
        len(docs),
        relaxed_filter,
        duration_ms,
    )

    cards = [doc_to_product_card(d) for d in docs]
    context_items = [
        {
            "name": c.name,
            "brand": c.brand,
            "category": c.category,
            "price_vnd": f"{c.min_price:,.0f} VNĐ",
            "in_stock": c.in_stock,
            "total_stock": c.total_stock,
            "specifications": c.specs_flat,
            "variants": [v.model_dump() for v in c.variants],
        }
        for c in cards
    ]
    context_str = relaxed_filter_note + json.dumps(context_items, ensure_ascii=False, indent=2)
    return cards, context_str
