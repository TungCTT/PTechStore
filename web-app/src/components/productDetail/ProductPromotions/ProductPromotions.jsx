import { formatVND } from "../productDetailData";
import "./ProductPromotions.css";

const formatPromoDiscount = (item) => {
  if (!item || item.value == null) return "";
  if (item.type === "PERCENTAGE") {
    return `Giảm ${Number(item.value)}%`;
  }
  return `Giảm ${formatVND(item.value)}`;
};

const formatVoucherDiscount = (voucher) => {
  if (!voucher) return "";
  if (voucher.type === "PERCENTAGE") {
    const base = `Giảm ${Number(voucher.value)}%`;
    return Number(voucher.maxDiscount) > 0
      ? `${base} (tối đa ${formatVND(voucher.maxDiscount)})`
      : base;
  }
  return `Giảm ${formatVND(voucher.value)}`;
};

export default function ProductPromotions({
  activePromotions = [],
  availableVouchers = [],
  collectedCodes = {},
  collectingCode = null,
  onCollectVoucher,
}) {
  if (activePromotions.length === 0 && availableVouchers.length === 0) {
    return null;
  }

  return (
    <>
      {activePromotions.length > 0 && (
        <div className="pdp-promo-box">
          <div className="pdp-promo-header">
            <span className="pdp-gift-icon">🎁</span>
            <span>Khuyến mãi đang áp dụng</span>
          </div>
          <ul className="pdp-promo-list">
            {activePromotions.map((promo, idx) => {
              const discountLabel = formatPromoDiscount(promo.matchedItem);
              return (
                <li key={promo.id || idx}>
                  <span className="pdp-promo-num">{idx + 1}</span>
                  <div className="pdp-promo-content">
                    <div className="pdp-promo-title-row">
                      <strong>{promo.name}</strong>
                      {discountLabel && (
                        <span className="pdp-promo-tag">{discountLabel}</span>
                      )}
                    </div>
                    {promo.description && (
                      <p className="pdp-promo-desc">{promo.description}</p>
                    )}
                    {promo.endDate && (
                      <span className="pdp-promo-date">
                        Áp dụng đến {promo.endDate}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {availableVouchers.length > 0 && (
        <div className="pdp-voucher-box">
          <div className="pdp-promo-header pdp-voucher-header">
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="#d70018"
              aria-hidden="true"
            >
              <path d="M20 7h-2.18A3 3 0 0 0 15 3c-1.3 0-2.4.84-2.82 2h-.36C11.4 3.84 10.3 3 9 3a3 3 0 0 0-2.82 4H4c-1.1 0-2 .9-2 2v2c0 .55.45 1 1 1h18c.55 0 1-.45 1-1V9c0-1.1-.9-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1h-2V6c0-.55.45-1 1-1zM9 5c.55 0 1 .45 1 1v1H8c-.55 0-1-.45-1-1s.45-1 1-1zm-5 8v7c0 1.1.9 2 2 2h5v-9H4zm9 9h5c1.1 0 2-.9 2-2v-7h-7v9z" />
            </svg>
            <span>Mã giảm giá khả dụng</span>
          </div>

          <div className="pdp-voucher-list">
            {availableVouchers.map((voucher) => {
              const isCollected = Boolean(collectedCodes[voucher.code]);
              const isCollecting = collectingCode === voucher.code;
              const minOrder = Number(voucher.minOrderValue);

              return (
                <div
                  key={voucher.id || voucher.code}
                  className="pdp-voucher-card"
                >
                  <div className="pdp-voucher-info">
                    <div className="pdp-voucher-code-row">
                      <span className="pdp-voucher-code">{voucher.code}</span>
                      <span className="pdp-voucher-discount">
                        {formatVoucherDiscount(voucher)}
                      </span>
                    </div>
                    <div className="pdp-voucher-meta">
                      {minOrder > 0 && (
                        <span>Đơn từ {formatVND(minOrder)}</span>
                      )}
                      {voucher.endDate && (
                        <span>HSD: {voucher.endDate}</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`pdp-voucher-btn ${
                      isCollected ? "is-collected" : ""
                    }`}
                    disabled={isCollected || isCollecting}
                    onClick={() => onCollectVoucher?.(voucher.code)}
                  >
                    {isCollected
                      ? "Đã lưu"
                      : isCollecting
                        ? "Đang lưu..."
                        : "Lưu mã"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
