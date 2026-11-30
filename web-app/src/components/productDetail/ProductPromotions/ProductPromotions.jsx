import { useEffect, useRef, useState } from "react";
import { formatVND } from "../productDetailData";
import "./ProductPromotions.css";

const PDP_PROMO_BANNERS = [
  {
    id: "installment",
    theme: "is-red",
    headline: "CHỌN TRẢ GÓP 0%",
    subline: "Trả Trước 0đ  |  Phụ phí 0đ",
    badges: ["VISA", "Mastercard", "JCB"],
  },
  {
    id: "vnpay",
    theme: "is-blue",
    headline: "THANH TOÁN VNPAY-QR",
    subline: "Quét mã 1 chạm  |  Xác nhận tức thì",
    badges: ["VNPAY", "ATM Nội địa"],
  },
  {
    id: "buildpc",
    theme: "is-dark",
    headline: "ƯU ĐÃI P-MEMBER ĐẾN 8%",
    subline: "Miễn phí giao nhanh  |  Bảo hành chính hãng",
    badges: ["P-Member", "VAT 100%"],
  },
];

const formatPromoDiscount = (item) => {
  if (!item || item.value == null) return "";
  if (item.type === "PERCENTAGE") {
    return `Giảm ${Number(item.value)}%`;
  }
  return `Giảm ${formatVND(item.value)}`;
};

const formatVoucherBadge = (voucher) => {
  if (!voucher) return "";
  if (voucher.type === "PERCENTAGE") {
    return `${Number(voucher.value) || 0}%`;
  }
  const val = Number(voucher.value) || 0;
  if (val >= 1000000) return `${+(val / 1000000).toFixed(1)}Tr`;
  if (val >= 1000) return `${Math.round(val / 1000)}K`;
  return formatVND(val);
};

const formatVoucherHeadline = (voucher) => {
  if (!voucher) return "";
  if (voucher.type === "PERCENTAGE") {
    const base = `Giảm ${Number(voucher.value)}%`;
    return Number(voucher.maxDiscount) > 0
      ? `${base} tối đa ${formatVND(voucher.maxDiscount)}`
      : base;
  }
  return `Giảm trực tiếp ${formatVND(voucher.value)}`;
};

const getRemainingDaysLabel = (endDate) => {
  if (!endDate) return { text: "Đang diễn ra", tone: "green" };
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return { text: `HSD: ${endDate}`, tone: "blue" };
  const diffDays = Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return { text: "Sắp hết hạn", tone: "blue" };
  if (diffDays <= 45) return { text: `Kết thúc sau ${diffDays} ngày`, tone: "blue" };
  return { text: "Đang diễn ra", tone: "green" };
};

export default function ProductPromotions({
  activePromotions = [],
  availableVouchers = [],
  collectedCodes = {},
  collectingCode = null,
  onCollectVoucher,
}) {
  const [bannerIdx, setBannerIdx] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const [activeVoucherIdx, setActiveVoucherIdx] = useState(0);
  const voucherTrackRef = useRef(null);

  useEffect(() => {
    if (bannerPaused) return undefined;
    const timer = setInterval(() => {
      setBannerIdx((prev) => (prev + 1) % PDP_PROMO_BANNERS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [bannerPaused]);

  const handlePrevBanner = () => {
    setBannerIdx(
      (prev) => (prev - 1 + PDP_PROMO_BANNERS.length) % PDP_PROMO_BANNERS.length
    );
  };

  const handleNextBanner = () => {
    setBannerIdx((prev) => (prev + 1) % PDP_PROMO_BANNERS.length);
  };

  const scrollVouchers = (direction) => {
    const track = voucherTrackRef.current;
    if (!track) return;
    const step = 258;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  const handleVoucherScroll = () => {
    const track = voucherTrackRef.current;
    if (!track || availableVouchers.length === 0) return;
    const cardWidth = 258;
    const idx = Math.round(track.scrollLeft / cardWidth);
    setActiveVoucherIdx(
      Math.max(0, Math.min(availableVouchers.length - 1, idx))
    );
  };

  const jumpToVoucher = (idx) => {
    const track = voucherTrackRef.current;
    if (!track) return;
    track.scrollTo({ left: idx * 258, behavior: "smooth" });
    setActiveVoucherIdx(idx);
  };

  const currentBanner = PDP_PROMO_BANNERS[bannerIdx];

  return (
    <>
      {/* 1. Banner chạy ngang 3 ảnh dưới phần Phiên bản / Màu sắc */}
      <div
        className="pdp-banner-slider"
        onMouseEnter={() => setBannerPaused(true)}
        onMouseLeave={() => setBannerPaused(false)}
      >
        <div className={`pdp-banner-slide ${currentBanner.theme}`}>
          <div className="pdp-banner-slide__left">
            <div className="pdp-banner-slide__title">
              {currentBanner.headline}
            </div>
            <div className="pdp-banner-slide__sub">{currentBanner.subline}</div>
          </div>
          <div className="pdp-banner-slide__badges">
            {currentBanner.badges.map((badge) => (
              <span key={badge} className="pdp-banner-badge">
                {badge}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="pdp-banner-nav pdp-banner-nav--prev"
          onClick={handlePrevBanner}
          aria-label="Banner trước"
        >
          ‹
        </button>
        <button
          type="button"
          className="pdp-banner-nav pdp-banner-nav--next"
          onClick={handleNextBanner}
          aria-label="Banner tiếp theo"
        >
          ›
        </button>

        <div className="pdp-banner-dots">
          {PDP_PROMO_BANNERS.map((b, i) => (
            <button
              key={b.id}
              type="button"
              className={`pdp-banner-dot ${i === bannerIdx ? "is-active" : ""}`}
              onClick={() => setBannerIdx(i)}
              aria-label={`Chuyển banner ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* 2. Khuyến mãi đang áp dụng (nếu sản phẩm có Promotion) */}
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

      {/* 3. Thanh kéo ngang trái/phải chọn & lưu Voucher */}
      {availableVouchers.length > 0 && (
        <div className="pdp-voucher-carousel-box">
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
            <span>Ưu đãi &amp; Mã giảm giá</span>
          </div>

          <div className="pdp-voucher-slider-wrap">
            {availableVouchers.length > 2 && (
              <button
                type="button"
                className="pdp-voucher-arrow pdp-voucher-arrow--prev"
                onClick={() => scrollVouchers(-1)}
                aria-label="Cuộn voucher sang trái"
              >
                ‹
              </button>
            )}

            <div
              className="pdp-voucher-track"
              ref={voucherTrackRef}
              onScroll={handleVoucherScroll}
            >
              {availableVouchers.map((voucher) => {
                const isCollected = Boolean(collectedCodes[voucher.code]);
                const isCollecting = collectingCode === voucher.code;
                const minOrder = Number(voucher.minOrderValue);
                const statusPill = getRemainingDaysLabel(voucher.endDate);

                return (
                  <div
                    key={voucher.id || voucher.code}
                    className="pdp-voucher-ticket"
                  >
                    <div className="pdp-voucher-ticket__badge">
                      <span>Giảm</span>
                      <strong>{formatVoucherBadge(voucher)}</strong>
                    </div>

                    <div className="pdp-voucher-ticket__body">
                      <div className="pdp-voucher-ticket__title">
                        <span className="pdp-voucher-ticket__code">
                          {voucher.code}
                        </span>{" "}
                        {formatVoucherHeadline(voucher)}
                      </div>
                      <div className="pdp-voucher-ticket__cond">
                        {minOrder > 0
                          ? `Đơn từ ${formatVND(minOrder)}`
                          : "Áp dụng mọi đơn hàng"}
                      </div>
                      <div className="pdp-voucher-ticket__foot">
                        <span
                          className={`pdp-voucher-pill pdp-voucher-pill--${statusPill.tone}`}
                        >
                          {statusPill.text}
                        </span>
                        <button
                          type="button"
                          className={`pdp-voucher-save-link ${
                            isCollected ? "is-collected" : ""
                          }`}
                          disabled={isCollected || isCollecting}
                          onClick={() => onCollectVoucher?.(voucher.code)}
                        >
                          {isCollected
                            ? "Đã lưu ✓"
                            : isCollecting
                              ? "Đang lưu..."
                              : "Thu thập ›"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {availableVouchers.length > 2 && (
              <button
                type="button"
                className="pdp-voucher-arrow pdp-voucher-arrow--next"
                onClick={() => scrollVouchers(1)}
                aria-label="Cuộn voucher sang phải"
              >
                ›
              </button>
            )}
          </div>

          {availableVouchers.length > 1 && (
            <div className="pdp-voucher-indicators">
              {availableVouchers.map((v, idx) => (
                <button
                  key={v.id || v.code}
                  type="button"
                  className={`pdp-voucher-dash ${
                    idx === activeVoucherIdx ? "is-active" : ""
                  }`}
                  onClick={() => jumpToVoucher(idx)}
                  aria-label={`Xem mã ${v.code}`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
