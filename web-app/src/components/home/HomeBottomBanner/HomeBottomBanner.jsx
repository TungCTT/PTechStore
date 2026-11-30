import { Link } from "react-router-dom";
import "./HomeBottomBanner.css";

export default function HomeBottomBanner() {
  return (
    <section className="home-bottom-section">
      <div className="container">
        <div className="home-bottom-banners">
          <Link
            to="/account?tab=tiers"
            className="home-promo-card home-promo-card--member"
          >
            <div className="home-promo-body">
              <span className="home-promo-eyebrow">★ P-Member Loyalty</span>
              <h3>Đặc quyền thành viên PTechStore</h3>
              <p>
                Tích điểm tự động sau mỗi đơn hàng, thăng hạng nhanh chóng và
                hưởng mức giảm giá độc quyền toàn hệ thống.
              </p>
              <div className="home-promo-tags">
                <span className="home-promo-tag">Giảm thêm đến 8%</span>
                <span className="home-promo-tag">Tích điểm tự động</span>
              </div>
            </div>

            <div className="home-promo-right">
              <div className="home-promo-medallion" aria-hidden="true">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 2.5L14.9 8.4L21.4 9.3L16.7 13.9L17.8 20.4L12 17.3L6.2 20.4L7.3 13.9L2.6 9.3L9.1 8.4L12 2.5Z"
                    fill="#FDE047"
                    stroke="#FEF08A"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="home-promo-cta">Xem hạng ›</span>
            </div>
          </Link>

          <Link
            to="/account?tab=vouchers"
            className="home-promo-card home-promo-card--voucher"
          >
            <div className="home-promo-body">
              <span className="home-promo-eyebrow">Kho ưu đãi độc quyền</span>
              <h3>Săn mã giảm đến 500.000đ</h3>
              <p>
                Lưu ngay bộ mã khuyến mãi mới nhất áp dụng trực tiếp khi thanh
                toán Laptop, Build PC và Gaming Gear chính hãng.
              </p>
              <div className="home-promo-tags">
                <span className="home-promo-tag">Laptop &amp; PC</span>
                <span className="home-promo-tag">Áp dụng VNPay &amp; COD</span>
              </div>
            </div>

            <div className="home-promo-right">
              <div className="home-promo-medallion" aria-hidden="true">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5V10a2 2 0 1 0 0 4v2.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5V14a2 2 0 1 0 0-4V7.5Z"
                    fill="#38BDF8"
                    fillOpacity="0.25"
                    stroke="#E0F2FE"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9.5 14.5L14.5 9.5M9.8 9.8h.01M14.2 14.2h.01"
                    stroke="#FFFFFF"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <span className="home-promo-cta">Lấy mã ngay ›</span>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
