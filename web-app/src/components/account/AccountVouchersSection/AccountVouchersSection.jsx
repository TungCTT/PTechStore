import { formatVND } from "../../category/categoryData";
import { formatDateVN } from "../accountHelpers";

export default function AccountVouchersSection({ vouchers = [], onCopyCode }) {
  return (
    <div className="acc-section-card">
      <div className="acc-section-head">
        <h2>Mã giảm giá khả dụng</h2>
        <span className="acc-section-count">{vouchers.length} mã</span>
      </div>

      {vouchers.length === 0 ? (
        <div className="acc-empty-box">
          <p>Hiện tại chưa có mã khuyến mãi nào khả dụng.</p>
        </div>
      ) : (
        <div className="acc-vouchers-grid">
          {vouchers.map((v) => {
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
                <button
                  type="button"
                  className="acc-btn acc-btn--outline-red"
                  onClick={() => onCopyCode?.(v.code)}
                >
                  Sao chép
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
