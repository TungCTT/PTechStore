import { useCallback, useEffect, useRef, useState } from "react";
import { formatVND } from "../../category/categoryData";
import { formatDateVN } from "../accountHelpers";
import "./AccountVouchersSection.css";

function VoucherCarouselBlock({
  title,
  items,
  emptyText,
  isCollected,
  onCollectCode,
  onCopyCode,
}) {
  const trackRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = trackRef.current;
    if (!el) return undefined;
    const handleResize = () => updateScrollState();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [items.length, updateScrollState]);

  const scrollByPage = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    const amount = Math.max(el.clientWidth - 20, 260);
    el.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  return (
    <div className="acc-section-card">
      <div className="acc-section-head">
        <h2>{title}</h2>
        <div className="acc-voucher-head-right">
          <span className="acc-section-count">{items.length} mã</span>
          {items.length > 2 && (
            <div className="acc-voucher-nav">
              <button
                type="button"
                className="acc-voucher-nav-btn"
                disabled={!canPrev}
                onClick={() => scrollByPage(-1)}
                aria-label="Xem mã trước"
              >
                ‹
              </button>
              <button
                type="button"
                className="acc-voucher-nav-btn"
                disabled={!canNext}
                onClick={() => scrollByPage(1)}
                aria-label="Xem mã tiếp theo"
              >
                ›
              </button>
            </div>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="acc-empty-box">
          <p>{emptyText}</p>
        </div>
      ) : (
        <div
          ref={trackRef}
          className="acc-vouchers-carousel"
          onScroll={updateScrollState}
        >
          {items.map((v) => {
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
                    {v.endDate
                      ? `HSD: ${formatDateVN(v.endDate)}`
                      : "Không giới hạn ngày"}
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
          })}
        </div>
      )}
    </div>
  );
}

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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <VoucherCarouselBlock
        title="Kho voucher đã thu thập của tôi"
        items={myVouchers}
        emptyText='Bạn chưa thu thập mã giảm giá nào. Hãy nhấn "Thu thập" ở danh sách ưu đãi bên dưới hoặc tại các trang danh mục sản phẩm!'
        isCollected
        onCopyCode={onCopyCode}
      />

      <VoucherCarouselBlock
        title="Mã giảm giá khả dụng khác"
        items={otherVouchers}
        emptyText="Bạn đã thu thập toàn bộ mã giảm giá hiện có trên hệ thống!"
        isCollected={false}
        onCollectCode={onCollectCode}
      />
    </div>
  );
}
