import asyncio
import logging
from typing import Any, Dict, List, Optional

from app.clients.spring_client import spring_client

logger = logging.getLogger(__name__)

TIER_FIXED_BENEFITS: Dict[str, Dict[str, str]] = {
    "bronze": {
        "display_name": "Hạng Đồng (Bronze)",
        "requirement": "Từ 0 điểm (hạng mặc định khi đăng ký tài khoản)",
        "discount": "0%",
        "benefits": (
            "- Tích lũy điểm thành viên trên mọi đơn hàng hoàn tất tại PTechStore.\n"
            "- Tham gia đầy đủ các chương trình khuyến mãi và sưu tầm voucher chung.\n"
            "- Hỗ trợ kỹ thuật và bảo hành chính hãng 12–36 tháng theo sản phẩm."
        ),
    },
    "silver": {
        "display_name": "Hạng Bạc (Silver)",
        "requirement": "Từ 500 điểm tích lũy",
        "discount": "2%",
        "benefits": (
            "- **Giảm trực tiếp 2%** giá trị sản phẩm trên mỗi đơn hàng.\n"
            "- Ưu tiên tiếp nhận hỗ trợ kỹ thuật và tư vấn cấu hình.\n"
            "- Tích lũy điểm nhanh hơn để nâng lên hạng Vàng (từ 2.000 điểm)."
        ),
    },
    "gold": {
        "display_name": "Hạng Vàng (Gold)",
        "requirement": "Từ 2.000 điểm tích lũy",
        "discount": "5%",
        "benefits": (
            "- **Giảm trực tiếp 5%** giá trị sản phẩm trên mỗi đơn hàng.\n"
            "- Ưu tiên xử lý bảo hành, đổi trả và hỗ trợ lắp đặt/cài đặt.\n"
            "- Nhận thông báo sớm các chương trình Flash Sale và mã giảm giá giới hạn."
        ),
    },
    "platinum": {
        "display_name": "Hạng Bạch Kim (Platinum)",
        "requirement": "Từ 5.000 điểm tích lũy",
        "discount": "8%",
        "benefits": (
            "- **Giảm trực tiếp 8%** giá trị sản phẩm trên mỗi đơn hàng.\n"
            "- Đặc quyền VIP: hỗ trợ kỹ thuật 1-1 và ưu tiên xử lý bảo hành nhanh.\n"
            "- Ưu đãi riêng dịp sinh nhật và tư vấn build PC cao cấp theo yêu cầu."
        ),
    },
}

_DEFAULT_TIERS_LIST: List[Dict[str, Any]] = [
    {"tierName": "Bronze", "minPoints": 0, "discountRate": 0, "description": "Hạng mặc định"},
    {"tierName": "Silver", "minPoints": 500, "discountRate": 2, "description": "Giảm 2%"},
    {"tierName": "Gold", "minPoints": 2000, "discountRate": 5, "description": "Giảm 5%"},
    {"tierName": "Platinum", "minPoints": 5000, "discountRate": 8, "description": "Giảm 8%"},
]


def _format_vnd(amount: Any) -> str:
    try:
        return f"{float(amount):,.0f} VNĐ"
    except (TypeError, ValueError):
        return f"{amount or 0} VNĐ"


def _format_number(val: Any) -> str:
    try:
        num = float(val)
        return f"{int(num):,}" if num.is_integer() else f"{num:,.2f}"
    except (TypeError, ValueError):
        return str(val or "0")


def handle_short_chitchat() -> str:
    return (
        "Cảm ơn vì bạn đã tương tác! Mình là trợ lý AI của **PTechStore** (Laptop & Linh kiện PC chính hãng). "
        "Mình có thể hỗ trợ bạn ngay các nội dung sau:\n"
        "- **Tư vấn & tìm kiếm sản phẩm:** Laptop Gaming, Văn phòng, VGA, CPU, RAM, SSD, Màn hình theo ngân sách.\n"
        "- **Khuyến mãi & Voucher:** Xem các chương trình giảm giá và mã ưu đãi đang áp dụng.\n"
        "- **Hạng thành viên:** Kiểm tra điểm tích lũy và quyền lợi hạng của bạn.\n"
        "- **Chính sách cửa hàng:** Đổi trả/hoàn tiền, bảo hành, thanh toán và giao hàng.\n"
        "- **Hỗ trợ hoàn tiền:** Tạo hoặc tra cứu tiến độ phiếu yêu cầu hoàn tiền.\n\n"
        "Bạn đang cần mình hỗ trợ vấn đề nào ạ?"
    )


def handle_shop_policy() -> str:
    return "\n".join([
        "**Chính sách bán hàng & hỗ trợ tại PTechStore:**",
        "",
        "1. **Chính sách Đổi trả & Hoàn tiền:**",
        "- Áp dụng trong vòng **7 ngày** kể từ ngày đơn hàng được **giao thành công** và đã hoàn tất **thanh toán**.",
        "- Thời gian xử lý hoàn tiền sau khi CSKH duyệt: **1–3 ngày làm việc** (đối với đơn COD) và **3–7 ngày làm việc** (đối với đơn VNPAY).",
        "- Điều kiện: Sản phẩm còn nguyên hộp, đầy đủ phụ kiện, hóa đơn và tem bảo hành/serial.",
        "",
        "2. **Chính sách Bảo hành:**",
        "- Tất cả Laptop & Linh kiện PC đều là hàng chính hãng, bảo hành **12–36 tháng** tùy dòng sản phẩm và nhà sản xuất.",
        "",
        "3. **Chính sách Thanh toán:**",
        "- Hỗ trợ **COD** (thanh toán khi nhận hàng) và **VNPAY** (ví điện tử / QR / thẻ ngân hàng).",
        "- Lưu ý: Đơn thanh toán qua VNPAY chưa hoàn tất sẽ tự động hủy sau **15 phút** để giải phóng tồn kho.",
        "",
        "4. **Chính sách Giao hàng:**",
        "- Hỗ trợ **Giao hàng tiêu chuẩn** toàn quốc hoặc **Nhận trực tiếp tại cửa hàng PTechStore**.",
    ])


async def handle_promotion_info() -> str:
    (promo_status, promo_data), (voucher_status, voucher_data) = await asyncio.gather(
        spring_client.get_active_promotions(),
        spring_client.get_available_vouchers(),
    )

    promotions: List[Dict[str, Any]] = promo_data if (promo_status < 400 and isinstance(promo_data, list)) else []
    vouchers: List[Dict[str, Any]] = voucher_data if (voucher_status < 400 and isinstance(voucher_data, list)) else []

    logger.info(
        "FastFlow promotion_info | promo_status=%d | promos=%d | voucher_status=%d | vouchers=%d",
        promo_status,
        len(promotions),
        voucher_status,
        len(vouchers),
    )

    if promo_status >= 400 and voucher_status >= 400:
        return (
            "Hiện chưa thể kết nối tới hệ thống khuyến mãi của PTechStore. "
            "Bạn vui lòng thử lại sau ít phút hoặc xem trực tiếp tại trang chủ PTechStore nhé."
        )

    if not promotions and not vouchers:
        return (
            "Hiện tại PTechStore chưa có chương trình khuyến mãi hay mã giảm giá công khai nào đang diễn ra. "
            "Bạn có thể theo dõi trang chủ hoặc hỏi mình tư vấn sản phẩm phù hợp ngân sách nhé!"
        )

    lines: List[str] = ["**Chương trình Khuyến mãi & Voucher đang áp dụng tại PTechStore:**"]

    if promotions:
        lines.append("\n**1. Chương trình giảm giá sản phẩm:**")
        for idx, promo in enumerate(promotions[:5], start=1):
            name = promo.get("name") or "Chương trình ưu đãi"
            start_d = promo.get("startDate") or "—"
            end_d = promo.get("endDate") or "—"
            desc = (promo.get("description") or "").strip()
            lines.append(f"- **{idx}. {name}** (Thời gian: {start_d} → {end_d})")
            if desc:
                lines.append(f"  _{desc}_")
            items = promo.get("items") or []
            for item in items[:4]:
                prod_name = item.get("productName") or item.get("sku") or "Sản phẩm"
                orig = _format_vnd(item.get("originalPrice"))
                disc = _format_vnd(item.get("discountedPrice"))
                lines.append(f"  • {prod_name}: ~~{orig}~~ → **{disc}**")
            if len(items) > 4:
                lines.append(f"  • *...và {len(items) - 4} sản phẩm ưu đãi khác*")

    if vouchers:
        lines.append("\n**2. Mã giảm giá (Voucher) khả dụng:**")
        for v in vouchers[:6]:
            code = v.get("code") or ""
            v_type = str(v.get("type") or "").upper()
            val = v.get("value")
            if v_type == "PERCENTAGE":
                discount_str = f"Giảm **{_format_number(val)}%**"
                if v.get("maxDiscount"):
                    discount_str += f" (tối đa {_format_vnd(v.get('maxDiscount'))})"
            else:
                discount_str = f"Giảm **{_format_vnd(val)}**"

            min_order = float(v.get("minOrderValue") or 0)
            min_str = f", đơn từ {_format_vnd(min_order)}" if min_order > 0 else ""
            end_d = v.get("endDate") or "—"
            lines.append(f"- Mã **`{code}`**: {discount_str}{min_str} *(HSD: {end_d})*")

    lines.append("\nNếu bạn muốn tìm sản phẩm đang được áp dụng ưu đãi theo tầm giá, cứ nhắn mình tư vấn nhé!")
    return "\n".join(lines)


def _build_all_tiers_overview(tiers: List[Dict[str, Any]]) -> str:
    sorted_tiers = sorted(tiers, key=lambda t: int(t.get("minPoints") or 0))
    lines = ["**Hệ thống hạng thành viên tại PTechStore:**"]
    for t in sorted_tiers:
        raw_name = str(t.get("tierName") or "")
        key = raw_name.strip().lower()
        fixed = TIER_FIXED_BENEFITS.get(key)
        min_pts = int(t.get("minPoints") or 0)
        rate = _format_number(t.get("discountRate") or 0)
        if fixed:
            lines.append(f"\n- **{fixed['display_name']}** (Từ {min_pts:,} điểm — Giảm **{rate}%**):")
            lines.append(fixed["benefits"])
        else:
            desc = t.get("description") or f"Giảm {rate}% giá trị đơn hàng"
            lines.append(f"\n- **{raw_name}** (Từ {min_pts:,} điểm — Giảm **{rate}%**): {desc}")
    return "\n".join(lines)


async def handle_member_tier_info(access_token: Optional[str]) -> str:
    if access_token and access_token.strip():
        status_code, data = await spring_client.get_my_tier(access_token)
        if status_code < 400 and isinstance(data, dict):
            raw_tier_name = str(data.get("tierName") or "Bronze").strip()
            tier_key = raw_tier_name.lower()
            fixed = TIER_FIXED_BENEFITS.get(tier_key)

            points = int(data.get("points") or 0)
            discount_rate = _format_number(data.get("discountRate") or 0)
            logger.info(
                "FastFlow member_tier_info | auth=user | tier=%s | points=%d",
                raw_tier_name,
                points,
            )
            next_tier = data.get("nextTierName")
            points_to_next = int(data.get("pointsToNextTier") or 0)

            display_name = fixed["display_name"] if fixed else raw_tier_name
            lines = [
                f"Thông tin **hạng thành viên** hiện tại của bạn tại PTechStore:",
                f"- **Hạng hiện tại:** {display_name}",
                f"- **Điểm tích lũy:** {points:,} điểm",
                f"- **Ưu đãi giảm giá thành viên:** {discount_rate}% trên mỗi đơn hàng",
            ]
            if next_tier:
                lines.append(f"- **Tiến độ lên hạng:** Còn thiếu **{points_to_next:,} điểm** để đạt hạng **{next_tier}**.")
            else:
                lines.append("- **Tiến độ lên hạng:** Bạn đang ở hạng thành viên cao nhất tại PTechStore!")

            if fixed:
                lines.append(f"\n**Quyền lợi cố định của {display_name}:**")
                lines.append(fixed["benefits"])

            return "\n".join(lines)

        if status_code == 401:
            logger.info("FastFlow member_tier_info | auth=expired_401")
            _, tiers_data = await spring_client.get_all_tiers()
            tiers = tiers_data if isinstance(tiers_data, list) and tiers_data else _DEFAULT_TIERS_LIST
            return (
                "Phiên đăng nhập của bạn đã hết hạn hoặc không hợp lệ nên mình chưa tra cứu được hạng cá nhân. "
                "Vui lòng **đăng nhập lại** để xem điểm tích lũy của bạn nhé.\n\n"
                + _build_all_tiers_overview(tiers)
            )

    logger.info("FastFlow member_tier_info | auth=guest")
    _, tiers_data = await spring_client.get_all_tiers()
    tiers = tiers_data if isinstance(tiers_data, list) and tiers_data else _DEFAULT_TIERS_LIST
    return (
        "Bạn chưa đăng nhập tài khoản PTechStore nên mình gửi bạn thông tin **chính sách các hạng thành viên** hiện hành "
        "(hãy **đăng nhập** nếu muốn mình kiểm tra chính xác điểm tích lũy và hạng hiện tại của bạn nhé):\n\n"
        + _build_all_tiers_overview(tiers)
    )
