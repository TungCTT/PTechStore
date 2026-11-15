import { useRef, useState } from "react";
import { PAYMENT_PROMOS } from "../productDetailData";
import "./ProductPromotions.css";

export default function ProductPromotions({ paymentPromos = PAYMENT_PROMOS }) {
  const scrollRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const totalDots = 9;

  const handleScroll = (dir) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = 230;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
    setActiveSlide((prev) =>
      Math.max(0, Math.min(totalDots - 1, prev + dir))
    );
  };

  return (
    <>
      {/* Khuyến mãi đi kèm */}
      <div className="pdp-promo-box">
        <div className="pdp-promo-header">
          <span className="pdp-gift-icon">🎁</span>
          <span>Khuyến mãi đi kèm</span>
        </div>
        <ul className="pdp-promo-list">
          <li>
            <span className="pdp-promo-num">1</span>
            <div>
              Nhận Voucher 500K - mua ngay Robot hút bụi lau nhà, Tivi, Tủ lạnh, Máy giặt
              (Voucher phát ngay về tin nhắn sau khi mua điện thoại, laptop){" "}
              <a href="#promo1">Xem chi tiết</a>
            </div>
          </li>
          <li>
            <span className="pdp-promo-num">2</span>
            <div>
              Trả góp 0% lãi suất, tối đa 9 tháng, trả trước từ 10% qua CTTC hoặc 0đ qua thẻ
              tín dụng <a href="#promo2">Xem chi tiết</a>
            </div>
          </li>
        </ul>
      </div>

      {/* Banner Chọn Trả Góp 0% VISA / Mastercard / JCB */}
      <div className="pdp-installment-banner">
        <div className="pdp-installment-left">
          <strong className="pdp-installment-headline">CHỌN TRẢ GÓP 0%</strong>
          <span className="pdp-installment-sub">
            Trả Trước 0<u>đ</u> <span className="pdp-installment-sep">|</span> Phụ phí 0<u>đ</u>
          </span>
        </div>
        <div className="pdp-installment-right">
          <span className="pdp-card-brand-visa">VISA</span>
          <span className="pdp-card-brand-mc">
            <span className="pdp-mc-circles">
              <i />
              <i />
            </span>
            <small>mastercard.</small>
          </span>
          <span className="pdp-card-brand-jcb">JCB</span>
        </div>
      </div>

      {/* Ưu đãi thanh toán */}
      <div className="pdp-payment-box">
        <div className="pdp-promo-header pdp-payment-header">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="#d70018"
            aria-hidden="true"
          >
            <path d="M20 7h-2.18A3 3 0 0 0 15 3c-1.3 0-2.4.84-2.82 2h-.36C11.4 3.84 10.3 3 9 3a3 3 0 0 0-2.82 4H4c-1.1 0-2 .9-2 2v2c0 .55.45 1 1 1h18c.55 0 1-.45 1-1V9c0-1.1-.9-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1h-2V6c0-.55.45-1 1-1zM9 5c.55 0 1 .45 1 1v1H8c-.55 0-1-.45-1-1s.45-1 1-1zm-5 8v7c0 1.1.9 2 2 2h5v-9H4zm9 9h5c1.1 0 2-.9 2-2v-7h-7v9z" />
          </svg>
          <span>Ưu đãi thanh toán</span>
        </div>

        <div className="pdp-payment-slider-wrap">
          <button
            type="button"
            className="pdp-payment-nav pdp-payment-nav--prev"
            onClick={() => handleScroll(-1)}
            aria-label="Trước"
          >
            ‹
          </button>

          <div className="pdp-payment-cards" ref={scrollRef}>
            {paymentPromos.map((item, idx) => (
              <div key={idx} className="pdp-payment-card">
                <span
                  className={`pdp-bank-badge pdp-bank-badge--${item.badgeType || "default"}`}
                  style={{
                    background: item.badgeColor,
                    color: item.badgeTextColor,
                  }}
                >
                  {item.bank}
                </span>
                <div className="pdp-payment-card-body">
                  <p>{item.title}</p>
                  <div className="pdp-payment-card-foot">
                    <span className="pdp-days-tag">{item.daysLeft}</span>
                    <a href="#bank-detail">Chi tiết ›</a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="pdp-payment-nav pdp-payment-nav--next"
            onClick={() => handleScroll(1)}
            aria-label="Tiếp"
          >
            ›
          </button>
        </div>

        <div className="pdp-payment-dashes">
          {Array.from({ length: totalDots }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`pdp-payment-dash ${idx === activeSlide ? "is-active" : ""}`}
              onClick={() => setActiveSlide(idx)}
              aria-label={`Trang ưu đãi ${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </>
  );
}
