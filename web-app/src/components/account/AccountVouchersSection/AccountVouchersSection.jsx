import { formatVND } from "../../category/categoryData";
import { formatDateVN } from "../accountHelpers";

export default function AccountVouchersSection({
  vouchers = [],
  collectedCodes = [],
  onCollectCode,
  onCopyCode,
}) {
  const collectedSet = new Set(
    collectedCodes.map((c) => String(c || "").trim().toUpperCase())
  );

  const myVouchers = vouchers.filter((v) =>
    collectedSet.has(String(v.code || "").trim().toUpperCase())
  );
  const otherVouchers = vouchers.filter(
    (v) => !collectedSet.has(String(v.code || "").trim().toUpperCase())
  );

  const renderCard = (v, isCollected) => {
    const benefitText =
      v.type === "PERCENTAGE"
        ? `Giảm ${v.value}%${
            v.maxDiscount ? ` (tối đa ${formatVND(v.maxDiscount)})` : ""
          }`
        : `Giảm ${formatVND(v.value)}`;

    const remaining =
      v.usageLimit != null
        ? Math.max(0, Number(v.usageLimit) - (Number(v.usedCount) || 0))
        : null;

    return (
      <div key={v.id || v.code} className="acc-voucher-card">
        <div className="acc-voucher-left">
          <span className="acc-voucher-code">{v.code}</span>
          <strong>{benefitText}</strong>
          <span className="acc-voucher-cond">
            {Number(v.minOrderValue) > 0
              ? `Đơn tối thiểu ${formatVND(v.minOrderValue)}`
              : "Áp dụng cho mọi đơn hàng"}
          </span>
          <span className="acc-voucher-meta">
            {v.endDate ? `HSD: ${formatDateVN(v.endDate)}` : "Không giới hạn ngày"}
            {remaining !== null ? ` · Còn ${remaining} lượt` : ""}
          </span>
        </div>
        {isCollected ? (
          <button
            type="button"
            className="acc-btn acc-btn--outline-red"
            onClick={() => onCopyCode?.(v.code)}
          >
            Sao chép
          </button>
        ) : (
          <button
            type="button"
            className="acc-btn acc-btn--primary"
            onClick={() => onCollectCode?.(v.code)}
          >
            Thu thập
          </button>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="acc-section-card">
        <div className="acc-section-head">
          <h2>Kho voucher đã thu thập của tôi</h2>
          <span className="acc-section-count">{myVouchers.length} mã</span>
        </div>

        {myVouchers.length === 0 ? (
          <div className="acc-empty-box">
            <p>
              Bạn chưa thu thập mã giảm giá nào. Hãy nhấn &ldquo;Thu thập&rdquo; ở
              danh sách ưu đãi bên dưới hoặc tại các trang danh mục sản phẩm!
            </p>
          </div>
        ) : (
          <div className="acc-vouchers-grid">
            {myVouchers.map((v) => renderCard(v, true))}
          </div>
        )}
      </div>

      <div className="acc-section-card">
        <div className="acc-section-head">
          <h2>Mã giảm giá khả dụng khác</h2>
          <span className="acc-section-count">{otherVouchers.length} mã</span>
        </div>

        {otherVouchers.length === 0 ? (
          <div className="acc-empty-box">
            <p>Bạn đã thu thập toàn bộ mã giảm giá hiện có trên hệ thống!</p>
          </div>
        ) : (
          <div className="acc-vouchers-grid">
            {otherVouchers.map((v) => renderCard(v, false))}
          </div>
        )}
      </div>
    </div>
  );
}
