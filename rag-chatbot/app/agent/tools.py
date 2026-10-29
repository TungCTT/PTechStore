import json
import logging
from typing import Any, Dict, List, Optional, Tuple

from app.clients.es_client import es_client
from app.clients.gemini_client import gemini_client
from app.clients.spring_client import spring_client
from app.schemas.chat_schema import (
    ActionType,
    ComparisonTableData,
    OrderItemSummary,
    OrderSummary,
    ProductCard,
    RouterDecision,
    VariantSummary,
)

logger = logging.getLogger(__name__)


def doc_to_product_card(doc: Dict[str, Any]) -> ProductCard:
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
        for v in (doc.get("variants") or [])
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
        specs_flat=doc.get("specs_flat") or {},
        variants=variants,
    )


def raw_order_to_summary(raw: Dict[str, Any]) -> OrderSummary:
    items = [
        OrderItemSummary(
            sku=it.get("sku", ""),
            item_name=it.get("itemName", ""),
            unit_price=float(it.get("unitPrice") or 0),
            quantity=int(it.get("quantity") or 0),
            subtotal=float(it.get("subtotal") or 0),
            image_url=it.get("imageUrl"),
        )
        for it in (raw.get("items") or [])
    ]
    return OrderSummary(
        id=str(raw.get("id", "")),
        order_code=raw.get("orderCode", ""),
        status=str(raw.get("status", "")),
        payment_method=str(raw.get("paymentMethod", "")),
        payment_status=str(raw.get("paymentStatus", "")),
        total_amount=float(raw.get("totalAmount") or 0),
        discount_amount=float(raw.get("discountAmount") or 0),
        shipping_fee=float(raw.get("shippingFee") or 0),
        recipient_name=raw.get("recipientName"),
        recipient_phone=raw.get("recipientPhone"),
        shipping_address=raw.get("shippingAddress"),
        note=raw.get("note"),
        created_at=str(raw.get("createdAt")) if raw.get("createdAt") else None,
        updated_at=str(raw.get("updatedAt")) if raw.get("updatedAt") else None,
        items=items,
    )


async def handle_recommend_products(
    decision: RouterDecision,
    user_message: str,
) -> Tuple[List[ProductCard], str]:
    query_text = decision.semantic_query or user_message
    query_vector = await gemini_client.embed_text(query_text, task_type="RETRIEVAL_QUERY")

    docs = await es_client.hybrid_search_products(
        query_text=query_text,
        query_vector=query_vector,
        brand=decision.brand,
        category=decision.category,
        min_price=decision.min_price,
        max_price=decision.max_price,
        only_in_stock=True,
        top_k=4,
    )

    relaxed_filter_note = ""
    if not docs and (decision.min_price is not None or decision.max_price is not None or decision.brand):
        # Nới lỏng bộ lọc nếu không tìm thấy sản phẩm khớp chính xác tuyệt đối
        docs = await es_client.hybrid_search_products(
            query_text=query_text,
            query_vector=query_vector,
            brand=None,
            category=decision.category,
            min_price=None,
            max_price=None,
            only_in_stock=True,
            top_k=4,
        )
        relaxed_filter_note = (
            "(Lưu ý: Không có sản phẩm khớp 100% bộ lọc giá/hãng hẹp của khách, "
            "đây là các sản phẩm gần nhất hiện đang còn hàng tại PTechStore).\n"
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


async def handle_compare_products(
    decision: RouterDecision,
    session_data: Dict[str, Any],
    user_message: str,
) -> Tuple[ComparisonTableData, str]:
    docs: List[Dict[str, Any]] = []

    if decision.product_names:
        docs = await es_client.find_products_by_names_or_ids(decision.product_names)

    if len(docs) < 2 and (decision.use_context_products or session_data.get("recent_products")):
        recent_ids = [p.get("product_id") or p.get("name", "") for p in session_data.get("recent_products", [])]
        context_docs = await es_client.find_products_by_names_or_ids(recent_ids[:3])
        seen = {d["product_id"] for d in docs}
        for cd in context_docs:
            if cd["product_id"] not in seen:
                docs.append(cd)
                seen.add(cd["product_id"])

    if len(docs) < 2:
        # Tìm theo ngữ nghĩa câu hỏi để lấy ít nhất 2 sản phẩm liên quan
        q_vec = await gemini_client.embed_text(user_message, task_type="RETRIEVAL_QUERY")
        fallback_docs = await es_client.hybrid_search_products(
            query_text=decision.semantic_query or user_message,
            query_vector=q_vec,
            top_k=3,
        )
        seen = {d["product_id"] for d in docs}
        for fd in fallback_docs:
            if fd["product_id"] not in seen:
                docs.append(fd)
                seen.add(fd["product_id"])
            if len(docs) >= 3:
                break

    cards = [doc_to_product_card(d) for d in docs[:3]]

    # Gom tất cả các khóa thông số kỹ thuật để tạo ma trận đối chiếu đồng nhất
    all_spec_keys: List[str] = []
    for c in cards:
        for k in c.specs_flat.keys():
            if k not in all_spec_keys:
                all_spec_keys.append(k)

    comparison_rows: List[Dict[str, Any]] = [
        {
            "criterion": "Giá bán ưu đãi",
            "values": {c.name: f"{c.min_price:,.0f} VNĐ" for c in cards},
        },
        {
            "criterion": "Thương hiệu",
            "values": {c.name: c.brand for c in cards},
        },
        {
            "criterion": "Tình trạng kho",
            "values": {c.name: f"Còn hàng ({c.total_stock})" if c.in_stock else "Hết hàng" for c in cards},
        },
    ]

    for key in all_spec_keys:
        comparison_rows.append(
            {
                "criterion": key,
                "values": {c.name: c.specs_flat.get(key, "—") for c in cards},
            }
        )

    table_data = ComparisonTableData(
        products=cards,
        spec_keys=all_spec_keys,
        comparison_rows=comparison_rows,
    )
    context_str = json.dumps(table_data.model_dump(), ensure_ascii=False, indent=2)
    return table_data, context_str


async def handle_order_tracking(
    decision: RouterDecision,
    session_data: Dict[str, Any],
    access_token: Optional[str],
) -> Tuple[List[OrderSummary], str]:
    order_code = decision.order_code or session_data.get("last_order_code")

    if not access_token:
        return (
            [],
            "Khách hàng CHƯA ĐĂNG NHẬP (thiếu Bearer JWT token). "
            + (
                f"Khách có cung cấp mã đơn {order_code}, nhưng API bảo mật của PTechStore yêu cầu đăng nhập để xem chi tiết đơn hàng."
                if order_code
                else "Vui lòng nhắc khách đăng nhập tài khoản để tra cứu đơn hàng."
            ),
        )

    if order_code:
        res = await spring_client.get_order_by_code(order_code, access_token=access_token)
        if res.get("ok") and res.get("order"):
            summary = raw_order_to_summary(res["order"])
            return [summary], json.dumps(summary.model_dump(), ensure_ascii=False, indent=2)
        return (
            [],
            f"Không tìm thấy đơn hàng có mã `{order_code}` thuộc tài khoản của khách hoặc khách không có quyền truy cập (Chi tiết: {res.get('error')}).",
        )

    res = await spring_client.get_my_orders(access_token=access_token)
    if res.get("ok"):
        raw_orders = res.get("orders") or []
        summaries = [raw_order_to_summary(o) for o in raw_orders[:5]]
        if not summaries:
            return [], "Tài khoản của khách hàng hiện chưa có đơn hàng nào trên hệ thống PTechStore."
        return summaries, json.dumps([s.model_dump() for s in summaries], ensure_ascii=False, indent=2)

    return [], f"Không thể truy xuất danh sách đơn hàng từ hệ thống (Mã lỗi: {res.get('status_code')})."


async def handle_return_or_cancel(
    decision: RouterDecision,
    session_data: Dict[str, Any],
    access_token: Optional[str],
    user_message: str,
) -> Tuple[List[OrderSummary], Optional[Dict[str, Any]], str]:
    # 1. Truy xuất chính sách đổi trả / hủy đơn / bảo hành từ Hybrid Store
    q_vec = await gemini_client.embed_text(decision.semantic_query or user_message, task_type="RETRIEVAL_QUERY")
    policy_chunks = await es_client.search_policies(
        query_text=decision.semantic_query or user_message,
        query_vector=q_vec,
        top_k=3,
    )
    policy_text = "\n\n".join([c.get("content", "") for c in policy_chunks])

    order_code = decision.order_code or session_data.get("last_order_code")
    orders_found: List[OrderSummary] = []
    action_result: Optional[Dict[str, Any]] = None
    order_context_note = "Khách hàng chưa cung cấp mã đơn hàng cụ thể hoặc chỉ hỏi chính sách chung."

    if access_token:
        target_order: Optional[OrderSummary] = None
        if order_code:
            res = await spring_client.get_order_by_code(order_code, access_token=access_token)
            if res.get("ok") and res.get("order"):
                target_order = raw_order_to_summary(res["order"])
        else:
            my_res = await spring_client.get_my_orders(access_token=access_token)
            if my_res.get("ok") and my_res.get("orders"):
                orders_found = [raw_order_to_summary(o) for o in my_res["orders"][:3]]
                if len(orders_found) == 1:
                    target_order = orders_found[0]

        if target_order:
            orders_found = [target_order]
            # Kiểm tra điều kiện và thực thi nếu khách đã xác nhận
            if decision.action_type == ActionType.CANCEL_ORDER:
                if target_order.status == "PENDING":
                    if decision.confirm_action:
                        cancel_res = await spring_client.cancel_order(target_order.id, access_token)
                        if cancel_res.get("ok") and cancel_res.get("order"):
                            updated = raw_order_to_summary(cancel_res["order"])
                            orders_found = [updated]
                            action_result = {
                                "action": "cancel_order",
                                "action_executed": True,
                                "success": True,
                                "order_code": updated.order_code,
                                "new_status": updated.status,
                            }
                        else:
                            action_result = {
                                "action": "cancel_order",
                                "action_executed": False,
                                "success": False,
                                "error": cancel_res.get("message"),
                            }
                    else:
                        action_result = {
                            "action": "cancel_order",
                            "action_executed": False,
                            "eligible": True,
                            "message": f"Đơn hàng {target_order.order_code} đang ở trạng thái PENDING, đủ điều kiện hủy. Hãy hỏi khách xác nhận ('Xác nhận hủy đơn {target_order.order_code}') để thực thi.",
                        }
                else:
                    action_result = {
                        "action": "cancel_order",
                        "action_executed": False,
                        "eligible": False,
                        "current_status": target_order.status,
                        "message": f"Đơn hàng {target_order.order_code} đang ở trạng thái {target_order.status}, không thể hủy tự động (chỉ hủy được khi PENDING).",
                    }

            elif decision.action_type == ActionType.RETURN_ORDER:
                if target_order.status == "DELIVERED":
                    if decision.confirm_action:
                        ret_res = await spring_client.return_order(
                            target_order.id,
                            reason=decision.return_reason or user_message,
                            access_token=access_token,
                        )
                        if ret_res.get("ok") and ret_res.get("order"):
                            updated = raw_order_to_summary(ret_res["order"])
                            orders_found = [updated]
                            action_result = {
                                "action": "return_order",
                                "action_executed": True,
                                "success": True,
                                "order_code": updated.order_code,
                                "new_status": updated.status,
                            }
                        else:
                            action_result = {
                                "action": "return_order",
                                "action_executed": False,
                                "success": False,
                                "error": ret_res.get("message"),
                            }
                    else:
                        action_result = {
                            "action": "return_order",
                            "action_executed": False,
                            "eligible": True,
                            "message": f"Đơn hàng {target_order.order_code} đã giao (DELIVERED), đủ điều kiện đăng ký đổi trả. Hãy hỏi khách xác nhận ('Xác nhận đổi trả đơn {target_order.order_code} kèm lý do') để hệ thống ghi nhận.",
                        }
                else:
                    action_result = {
                        "action": "return_order",
                        "action_executed": False,
                        "eligible": False,
                        "current_status": target_order.status,
                        "message": f"Đơn hàng {target_order.order_code} đang ở trạng thái {target_order.status}. Chỉ đơn hàng đã giao thành công (DELIVERED) mới có thể đăng ký đổi trả.",
                    }

            order_context_note = json.dumps(
                {
                    "orders": [o.model_dump() for o in orders_found],
                    "action_evaluation": action_result,
                },
                ensure_ascii=False,
                indent=2,
            )
    elif decision.action_type in (ActionType.CANCEL_ORDER, ActionType.RETURN_ORDER):
        order_context_note = (
            "Khách hàng muốn thực hiện hủy/đổi trả đơn hàng nhưng CHƯA ĐĂNG NHẬP (thiếu Bearer JWT Token). "
            "Hãy giải thích chính sách và nhắc khách đăng nhập để hệ thống kiểm tra đơn và hỗ trợ."
        )

    combined_context = (
        f"--- CHÍNH SÁCH ĐỔI TRẢ & BẢO HÀNH PTECHSTORE ---\n{policy_text}\n\n"
        f"--- THÔNG TIN ĐƠN HÀNG & KIỂM TRA ĐIỀU KIỆN ---\n{order_context_note}"
    )
    return orders_found, action_result, combined_context
