from dataclasses import dataclass
from datetime import datetime
import logging
import re
from typing import Any, Dict, List, Optional

from app.agent.prompts import REFUND_EXTRACTOR_SYSTEM_PROMPT
from app.clients.gemini_client import gemini_client
from app.clients.spring_client import spring_client
from app.schemas.chat_schema import RefundAction, RefundFlowState, RefundStep

logger = logging.getLogger(__name__)

_ORDER_CODE_RE = re.compile(r"\b(ORD-\d{8}-\d+)\b", re.IGNORECASE)
_VN_PHONE_VALID_RE = re.compile(r"^(\+84\d{9,10}|\d{9,11})$")

_PAYMENT_METHOD_LABELS = {
    "COD": "Thanh toán khi nhận hàng (COD)",
    "VNPAY": "Ví / Cổng thanh toán VNPAY",
    "BANK_TRANSFER": "Chuyển khoản ngân hàng",
    "MOMO": "Ví MoMo",
    "CREDIT_CARD": "Thẻ tín dụng",
    "OTHER": "Khác",
}

_REFUND_STATUS_LABELS = {
    "PENDING": "Chờ duyệt",
    "APPROVED": "Đã duyệt (đang xử lý hoàn tiền)",
    "REJECTED": "Từ chối",
    "REFUNDED": "Đã hoàn tiền",
    "CANCELLED": "Đã hủy",
}


@dataclass
class RefundTurnOutcome:
    answer: str
    next_flow: Optional[Dict[str, Any]] = None
    refund_ticket: Optional[Dict[str, Any]] = None
    refund_flow_step: Optional[str] = None
    switch_to_normal_router: bool = False


def _format_vnd(amount: Any) -> str:
    try:
        return f"{float(amount):,.0f} VNĐ"
    except (TypeError, ValueError):
        return str(amount or "0") + " VNĐ"


def _format_dt(value: Any) -> str:
    if not value:
        return "—"
    if isinstance(value, str):
        try:
            dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
            return dt.strftime("%d/%m/%Y %H:%M")
        except ValueError:
            return value
    return str(value)


def _normalize_phone(raw: Optional[str]) -> str:
    if not raw:
        return ""
    return re.sub(r"[\s.\-]", "", raw.strip())


def _is_valid_vn_phone(phone: str) -> bool:
    return bool(phone and _VN_PHONE_VALID_RE.match(phone))


def _auth_required_outcome(expired: bool = False) -> RefundTurnOutcome:
    msg = (
        "Phiên đăng nhập của bạn đã hết hạn hoặc không hợp lệ. Vui lòng **đăng nhập lại** tài khoản PTechStore để tiếp tục yêu cầu hoàn tiền nhé."
        if expired
        else "Để kiểm tra đơn hàng và tạo phiếu yêu cầu hoàn tiền, bạn vui lòng **đăng nhập tài khoản** PTechStore trước nhé."
    )
    return RefundTurnOutcome(answer=msg, next_flow=None)


def _build_reason_phone_prompt(flow: RefundFlowState, phone_error: Optional[str] = None) -> str:
    elig = flow.eligibility_data or {}
    order_code = flow.order_code or elig.get("orderCode", "")
    items = elig.get("itemsSummary") or []
    items_line = ", ".join(items[:3]) + ("..." if len(items) > 3 else "") if items else "Đơn hàng của bạn"
    suggested_phone = elig.get("suggestedPhone")
    phone_source = elig.get("phoneSource")
    phone_label = "tài khoản của bạn" if phone_source == "USER_PROFILE" else "thông tin người nhận trên đơn"

    lines = [
        f"Đơn hàng **{order_code}** ({items_line} — Tổng tiền: **{_format_vnd(elig.get('totalAmount'))}**, giao ngày **{_format_dt(elig.get('deliveredAt'))}**) **đủ điều kiện hoàn tiền** (hạn đến **{_format_dt(elig.get('refundDeadline'))}**)."
    ]

    if phone_error:
        lines.append(f"\n⚠️ {phone_error}")

    need_reason = not (flow.reason and flow.reason.strip())
    need_phone = not flow.phone_confirmed

    if need_reason and need_phone:
        lines.append("\nĐể mình lập phiếu yêu cầu hoàn tiền, bạn vui lòng cung cấp:")
        lines.append("1. **Lý do hoàn tiền** (VD: lỗi phần cứng, màn hình sọc, giao sai cấu hình...).")
        if suggested_phone:
            lines.append(
                f"2. **Xác nhận SĐT liên hệ:** Hệ thống đang ghi nhận số **{suggested_phone}** (lấy từ {phone_label}). "
                "Bạn muốn **dùng số này** hay nhập **một SĐT mới**?"
            )
        else:
            lines.append("2. **Số điện thoại liên hệ** để CSKH gọi xác nhận và hỗ trợ hoàn tiền.")
    elif need_reason:
        lines.append(f"\nMình đã ghi nhận SĐT liên hệ là **{flow.contact_phone}**.")
        lines.append("Bạn vui lòng cho biết **lý do muốn hoàn tiền** của đơn hàng này nhé.")
    elif need_phone:
        lines.append(f"\nMình đã ghi nhận lý do hoàn tiền: *\"{flow.reason}\"*.")
        if suggested_phone:
            lines.append(
                f"Bạn xác nhận giúp mình **SĐT liên lạc** sẽ dùng **{suggested_phone}** (từ {phone_label}) "
                "hay bạn muốn dùng **một SĐT mới**?"
            )
        else:
            lines.append("Bạn vui lòng cung cấp **số điện thoại liên hệ** để CSKH liên lạc xử lý phiếu nhé.")

    return "\n".join(lines)


def _build_confirm_summary(flow: RefundFlowState) -> str:
    elig = flow.eligibility_data or {}
    items = elig.get("itemsSummary") or []
    items_line = ", ".join(items[:4]) + ("..." if len(items) > 4 else "") if items else "—"
    method_label = _PAYMENT_METHOD_LABELS.get(
        str(elig.get("paymentMethod") or ""), str(elig.get("paymentMethod") or "—")
    )
    return "\n".join([
        "Vui lòng kiểm tra lại thông tin **phiếu yêu cầu hoàn tiền** trước khi mình lưu lên hệ thống:",
        f"- **Mã đơn hàng:** {flow.order_code}",
        f"- **Sản phẩm:** {items_line}",
        f"- **Số tiền hoàn dự kiến:** {_format_vnd(elig.get('totalAmount'))}",
        f"- **Phương thức thanh toán:** {method_label}",
        f"- **Ngày giao hàng:** {_format_dt(elig.get('deliveredAt'))}",
        f"- **Lý do hoàn tiền:** {flow.reason}",
        f"- **SĐT liên lạc:** {flow.contact_phone}",
        "",
        "Bạn vui lòng nhắn **Xác nhận** để gửi phiếu, **Sửa** (kèm thông tin muốn đổi) hoặc **Hủy** nhé.",
    ])


async def _evaluate_and_advance_order(
    flow: RefundFlowState,
    order_code: str,
    access_token: str,
) -> RefundTurnOutcome:
    status_code, data = await spring_client.check_refund_eligibility(order_code, access_token)
    if status_code == 401:
        return _auth_required_outcome(expired=True)
    if status_code >= 400 or not isinstance(data, dict):
        flow.order_code = None
        flow.step = RefundStep.AWAIT_ORDER_CODE
        return RefundTurnOutcome(
            answer=f"Không thể kiểm tra đơn hàng **{order_code}** lúc này ({data}). Bạn vui lòng thử lại mã đơn khác hoặc nhắn **Hủy** nhé.",
            next_flow=flow.model_dump(),
            refund_flow_step=flow.step.value,
        )

    if not data.get("eligible"):
        logger.info("Refund eligibility rejected | order=%s | code=%s", order_code, data.get("ineligibleCode"))
        backend_msg = data.get("message") or f"Đơn hàng {order_code} không đủ điều kiện hoàn tiền."
        flow.order_code = None
        flow.eligibility_data = None
        flow.step = RefundStep.AWAIT_ORDER_CODE
        return RefundTurnOutcome(
            answer=(
                f"{backend_msg}\n\n"
                "Lưu ý: PTechStore chỉ hỗ trợ tạo phiếu hoàn tiền cho đơn hàng **đã giao thành công** và **đã thanh toán** trong vòng **7 ngày** kể từ ngày giao.\n"
                "Bạn có muốn kiểm tra **mã đơn hàng khác** không? (Hoặc nhắn **Hủy** nếu không cần nữa)."
            ),
            next_flow=flow.model_dump(),
            refund_flow_step=flow.step.value,
        )

    flow.order_code = data.get("orderCode") or order_code.upper()
    flow.eligibility_data = data
    flow.step = RefundStep.AWAIT_REASON_AND_PHONE
    flow.phone_confirmed = False
    flow.contact_phone = None
    logger.info("Refund eligibility passed | order=%s -> next_step=%s", flow.order_code, flow.step.value)

    return RefundTurnOutcome(
        answer=_build_reason_phone_prompt(flow),
        next_flow=flow.model_dump(),
        refund_flow_step=flow.step.value,
    )


async def _prompt_order_selection(flow: RefundFlowState, access_token: str) -> RefundTurnOutcome:
    status_code, orders = await spring_client.get_my_orders(access_token)
    if status_code == 401:
        return _auth_required_outcome(expired=True)

    eligible_orders: List[Dict[str, Any]] = []
    if status_code < 400 and isinstance(orders, list):
        eligible_orders = [
            o for o in orders
            if o.get("status") == "DELIVERED" and o.get("paymentStatus") == "PAID"
        ]

    if eligible_orders:
        top_orders = eligible_orders[:5]
        flow.candidate_orders = [o.get("orderCode", "") for o in top_orders if o.get("orderCode")]
        lines = [
            "Mình có thể hỗ trợ bạn tạo phiếu yêu cầu hoàn tiền. Dưới đây là các đơn hàng **đã giao & đã thanh toán** gần đây của bạn:"
        ]
        for idx, o in enumerate(top_orders, start=1):
            items = o.get("items") or []
            first_name = items[0].get("itemName", "Sản phẩm") if items else "Sản phẩm"
            extra = f" (+{len(items) - 1} SP)" if len(items) > 1 else ""
            delivered_str = _format_dt(o.get("deliveredAt")) if o.get("deliveredAt") else "Chưa ghi nhận ngày giao"
            lines.append(
                f"{idx}. **{o.get('orderCode')}** — {first_name}{extra} — **{_format_vnd(o.get('totalAmount'))}** (Giao: {delivered_str})"
            )
        lines.append("\nBạn hãy nhắn **số thứ tự** (VD: `1`) hoặc nhập trực tiếp **mã đơn hàng** (`ORD-...`) cần hoàn tiền nhé.")
        return RefundTurnOutcome(
            answer="\n".join(lines),
            next_flow=flow.model_dump(),
            refund_flow_step=flow.step.value,
        )

    flow.candidate_orders = []
    return RefundTurnOutcome(
        answer=(
            "Bạn vui lòng cung cấp **mã đơn hàng** (`ORD-...`) cần hoàn tiền để mình kiểm tra điều kiện giúp bạn nhé.\n"
            "*(Hiện tại tài khoản của bạn chưa ghi nhận đơn nào ở trạng thái Đã giao & Đã thanh toán. Nếu cần tra cứu mã cụ thể hãy nhập mã đơn, hoặc nhắn **Hủy** để kết thúc)*."
        ),
        next_flow=flow.model_dump(),
        refund_flow_step=flow.step.value,
    )


async def handle_refund_status(access_token: Optional[str]) -> RefundTurnOutcome:
    if not access_token or not access_token.strip():
        return _auth_required_outcome(expired=False)

    status_code, data = await spring_client.get_my_refund_requests(access_token)
    if status_code == 401:
        return _auth_required_outcome(expired=True)
    if status_code >= 400 or not isinstance(data, list):
        return RefundTurnOutcome(
            answer=f"Không thể tra cứu danh sách phiếu hoàn tiền lúc này ({data}). Bạn vui lòng thử lại sau nhé."
        )

    if not data:
        return RefundTurnOutcome(
            answer="Hiện tại bạn chưa có phiếu yêu cầu hoàn tiền nào trên hệ thống. Nếu bạn muốn tạo phiếu cho đơn hàng đã giao & đã thanh toán, hãy nhắn cho mình biết nhé!"
        )

    lines = ["Dưới đây là danh sách các **phiếu yêu cầu hoàn tiền** gần đây của bạn:"]
    logger.info("Refund status lookup | count=%d", len(data))
    for idx, ticket in enumerate(data[:5], start=1):
        st_code = str(ticket.get("status") or "")
        st_label = _REFUND_STATUS_LABELS.get(st_code, st_code)
        note_part = f" · Ghi chú CSKH: *{ticket.get('adminNote')}*" if ticket.get("adminNote") else ""
        lines.append(
            f"{idx}. **{ticket.get('ticketCode')}** (Đơn **{ticket.get('orderCode')}**) — "
            f"**{st_label}** — {_format_vnd(ticket.get('refundAmount'))} — SĐT: {ticket.get('contactPhone')}{note_part}"
        )
    return RefundTurnOutcome(answer="\n".join(lines))


async def handle_refund_turn(
    user_message: str,
    history: List[Dict[str, str]],
    current_flow: Optional[Dict[str, Any]],
    access_token: Optional[str],
    initial_order_code: Optional[str] = None,
    initial_reason: Optional[str] = None,
) -> RefundTurnOutcome:
    if not access_token or not access_token.strip():
        return _auth_required_outcome(expired=False)

    # Khởi tạo luồng mới khi chưa có refund_flow active trong Redis
    if not current_flow or not current_flow.get("active"):
        order_code = initial_order_code.strip().upper() if initial_order_code else None
        if not order_code:
            match = _ORDER_CODE_RE.search(user_message)
            if match:
                order_code = match.group(1).upper()

        flow = RefundFlowState(
            active=True,
            step=RefundStep.AWAIT_ORDER_CODE,
            order_code=order_code,
            reason=initial_reason.strip() if initial_reason and initial_reason.strip() else None,
        )
        if order_code:
            return await _evaluate_and_advance_order(flow, order_code, access_token)
        return await _prompt_order_selection(flow, access_token)

    # Đang ở giữa luồng nhiều lượt
    flow = RefundFlowState.model_validate(current_flow)
    extraction = await gemini_client.extract_refund_turn(
        user_message=user_message,
        history=history,
        flow_state=current_flow,
        extractor_system_prompt=REFUND_EXTRACTOR_SYSTEM_PROMPT,
    )
    logger.info(
        "Refund turn | step=%s | action=%s | order=%s",
        flow.step.value,
        extraction.action.value,
        extraction.order_code or flow.order_code,
    )

    if extraction.action == RefundAction.CANCEL:
        return RefundTurnOutcome(
            answer="Đã hủy thao tác tạo phiếu yêu cầu hoàn tiền. Nếu bạn cần tư vấn sản phẩm hoặc hỗ trợ khác cứ nhắn mình nhé!",
            next_flow=None,
        )

    if extraction.action == RefundAction.SWITCH_TOPIC:
        return RefundTurnOutcome(
            answer="",
            next_flow=None,
            switch_to_normal_router=True,
        )

    # Bước 1: Thu thập mã đơn hàng
    if flow.step == RefundStep.AWAIT_ORDER_CODE:
        target_code = extraction.order_code.strip().upper() if extraction.order_code else None
        if not target_code and extraction.selected_order_index:
            idx = extraction.selected_order_index
            if 1 <= idx <= len(flow.candidate_orders):
                target_code = flow.candidate_orders[idx - 1]
        if not target_code:
            match = _ORDER_CODE_RE.search(user_message)
            if match:
                target_code = match.group(1).upper()

        if extraction.reason and extraction.reason.strip():
            flow.reason = extraction.reason.strip()

        if not target_code:
            if flow.candidate_orders:
                return RefundTurnOutcome(
                    answer=(
                        "Mình chưa nhận diện được mã đơn hàng bạn chọn. "
                        f"Bạn vui lòng nhắn **số thứ tự từ 1 đến {len(flow.candidate_orders)}** hoặc nhập mã **ORD-...** nhé (hoặc nhắn **Hủy** để dừng)."
                    ),
                    next_flow=flow.model_dump(),
                    refund_flow_step=flow.step.value,
                )
            return RefundTurnOutcome(
                answer="Bạn vui lòng nhập **mã đơn hàng** dạng `ORD-...` cần hoàn tiền nhé (hoặc nhắn **Hủy** để dừng).",
                next_flow=flow.model_dump(),
                refund_flow_step=flow.step.value,
            )

        return await _evaluate_and_advance_order(flow, target_code, access_token)

    # Bước 2: Thu thập lý do & xác nhận SĐT liên lạc
    if flow.step == RefundStep.AWAIT_REASON_AND_PHONE:
        if extraction.order_code and extraction.order_code.strip().upper() != (flow.order_code or "").upper():
            return await _evaluate_and_advance_order(flow, extraction.order_code.strip().upper(), access_token)

        if extraction.reason and extraction.reason.strip():
            flow.reason = extraction.reason.strip()

        phone_error: Optional[str] = None
        if extraction.new_phone:
            normalized = _normalize_phone(extraction.new_phone)
            if _is_valid_vn_phone(normalized):
                flow.contact_phone = normalized
                flow.phone_confirmed = True
            else:
                phone_error = (
                    f"Số điện thoại `{extraction.new_phone}` chưa đúng định dạng "
                    "(cần 9–11 chữ số hoặc `+84...`). Bạn vui lòng nhập lại nhé."
                )
        elif extraction.use_suggested_phone:
            suggested = (flow.eligibility_data or {}).get("suggestedPhone")
            if suggested:
                normalized_suggested = _normalize_phone(suggested)
                if _is_valid_vn_phone(normalized_suggested):
                    flow.contact_phone = normalized_suggested
                    flow.phone_confirmed = True
                else:
                    phone_error = "Số điện thoại gợi ý chưa hợp lệ, bạn vui lòng nhập trực tiếp SĐT liên hệ mới nhé."
            else:
                phone_error = "Tài khoản chưa có số điện thoại mặc định, bạn vui lòng nhập trực tiếp SĐT liên hệ nhé."

        if flow.reason and flow.reason.strip() and flow.phone_confirmed and flow.contact_phone and not phone_error:
            flow.step = RefundStep.AWAIT_FINAL_CONFIRM
            return RefundTurnOutcome(
                answer=_build_confirm_summary(flow),
                next_flow=flow.model_dump(),
                refund_flow_step=flow.step.value,
            )

        return RefundTurnOutcome(
            answer=_build_reason_phone_prompt(flow, phone_error=phone_error),
            next_flow=flow.model_dump(),
            refund_flow_step=flow.step.value,
        )

    # Bước 3: Xác nhận cuối & lưu ticket vào DB
    if flow.step == RefundStep.AWAIT_FINAL_CONFIRM:
        if extraction.action == RefundAction.CONFIRM:
            status_code, result = await spring_client.create_refund_request(
                order_code=flow.order_code or "",
                reason=flow.reason or "",
                contact_phone=flow.contact_phone or "",
                access_token=access_token,
            )
            if status_code == 401:
                return _auth_required_outcome(expired=True)
            if status_code >= 400 or not isinstance(result, dict):
                return RefundTurnOutcome(
                    answer=(
                        f"Không thể tạo phiếu hoàn tiền cho đơn **{flow.order_code}**: {result}.\n"
                        "Nếu muốn kiểm tra đơn khác, bạn hãy nhắn lại giúp mình nhé."
                    ),
                    next_flow=None,
                )

            method = str(result.get("paymentMethod") or (flow.eligibility_data or {}).get("paymentMethod") or "")
            logger.info(
                "Refund ticket created | ticket=%s | order=%s | method=%s",
                result.get("ticketCode"),
                result.get("orderCode"),
                method,
            )
            if method == "COD":
                timeline_note = (
                    "Với đơn **COD**, bộ phận CSKH sẽ gọi qua số **"
                    f"{result.get('contactPhone')}** để xác nhận thông tin tài khoản ngân hàng và hoàn tiền trong **1–3 ngày làm việc** sau khi duyệt."
                )
            else:
                timeline_note = (
                    f"Với đơn thanh toán qua **{_PAYMENT_METHOD_LABELS.get(method, method)}**, "
                    "tiền sẽ được hoàn về tài khoản/thẻ đã thanh toán trong **3–7 ngày làm việc** sau khi duyệt."
                )

            answer = "\n".join([
                f"Đã ghi nhận thành công **phiếu yêu cầu hoàn tiền `{result.get('ticketCode')}`**!",
                f"- **Mã đơn hàng:** {result.get('orderCode')}",
                f"- **Số tiền hoàn dự kiến:** {_format_vnd(result.get('refundAmount'))}",
                f"- **SĐT liên lạc:** {result.get('contactPhone')}",
                f"- **Lý do:** {result.get('reason')}",
                f"- **Trạng thái hiện tại:** Chờ duyệt",
                "",
                timeline_note,
                "📌 **Lưu ý:** Bạn vui lòng giữ nguyên hộp, phụ kiện, hóa đơn và tem bảo hành/serial sản phẩm để quá trình kiểm tra diễn ra nhanh chóng nhé.",
            ])
            return RefundTurnOutcome(
                answer=answer,
                next_flow=None,
                refund_ticket=result,
                refund_flow_step=None,
            )

        has_inline_edits = bool(extraction.order_code or extraction.reason or extraction.new_phone or extraction.use_suggested_phone)
        if extraction.action == RefundAction.EDIT or has_inline_edits:
            if extraction.order_code and extraction.order_code.strip().upper() != (flow.order_code or "").upper():
                return await _evaluate_and_advance_order(flow, extraction.order_code.strip().upper(), access_token)

            if extraction.reason and extraction.reason.strip():
                flow.reason = extraction.reason.strip()

            phone_error = None
            if extraction.new_phone:
                normalized = _normalize_phone(extraction.new_phone)
                if _is_valid_vn_phone(normalized):
                    flow.contact_phone = normalized
                    flow.phone_confirmed = True
                else:
                    phone_error = f"Số điện thoại `{extraction.new_phone}` chưa hợp lệ (cần 9–11 chữ số hoặc `+84...`)."
            elif extraction.use_suggested_phone:
                suggested = (flow.eligibility_data or {}).get("suggestedPhone")
                if suggested:
                    flow.contact_phone = _normalize_phone(suggested)
                    flow.phone_confirmed = True

            if phone_error:
                flow.step = RefundStep.AWAIT_REASON_AND_PHONE
                flow.phone_confirmed = False
                return RefundTurnOutcome(
                    answer=_build_reason_phone_prompt(flow, phone_error=phone_error),
                    next_flow=flow.model_dump(),
                    refund_flow_step=flow.step.value,
                )

            if not has_inline_edits:
                flow.step = RefundStep.AWAIT_REASON_AND_PHONE
                flow.phone_confirmed = False
                return RefundTurnOutcome(
                    answer=(
                        "Bạn muốn cập nhật thông tin nào cho phiếu hoàn tiền?\n"
                        "- Nhập **lý do mới**, **SĐT liên lạc mới**, hoặc **mã đơn hàng mới** (`ORD-...`) để mình cập nhật lại nhé."
                    ),
                    next_flow=flow.model_dump(),
                    refund_flow_step=flow.step.value,
                )

            return RefundTurnOutcome(
                answer=_build_confirm_summary(flow),
                next_flow=flow.model_dump(),
                refund_flow_step=flow.step.value,
            )

        return RefundTurnOutcome(
            answer=_build_confirm_summary(flow),
            next_flow=flow.model_dump(),
            refund_flow_step=flow.step.value,
        )

    return RefundTurnOutcome(
        answer="Luồng hoàn tiền không hợp lệ, mình đã đặt lại phiên hỗ trợ. Bạn vui lòng nhắn lại yêu cầu hoàn tiền nếu cần nhé.",
        next_flow=None,
    )
