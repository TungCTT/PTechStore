import { Link } from "react-router-dom";
import {
  CallIcon,
  MailIcon,
  ShieldCheckIcon,
  TruckIcon,
} from "../../components/common/Icons/Icons";
import Logo from "../../components/common/Logo/Logo";
import "./Footer.css";

const POLICY_LINKS = [
  { label: "Chính sách đổi trả (1 đổi 1 trong 7 ngày)", to: "/account?tab=policies" },
  { label: "Chính sách hoàn tiền", to: "/account?tab=policies" },
  { label: "Chính sách thanh toán & VNPay", to: "/account?tab=policies" },
  { label: "Chính sách bảo hành chính hãng", to: "/account?tab=policies" },
  { label: "Chính sách bảo mật thông tin", to: "/account?tab=policies" },
];

const SERVICE_LINKS = [
  { label: "Tra cứu đơn hàng", to: "/account?tab=orders" },
  { label: "Khuyến mãi đang diễn ra", to: "/category/laptop" },
  { label: "Kho Voucher ưu đãi", to: "/account?tab=vouchers" },
  { label: "Hạng thành viên & Tích điểm", to: "/account?tab=tiers" },
  { label: "Tài khoản của tôi", to: "/account" },
];

const PAYMENT_METHODS = [
  "VNPay",
  "VNPay-QR",
  "COD",
];

const SOCIAL_CHANNELS = ["Facebook", "YouTube", "TikTok", "Zalo"];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__main">
        <div className="footer__grid">
          <div className="footer__col footer__brand">
            <Link
              to="/"
              className="footer__logo"
              aria-label="PTechStore - Trang chủ"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              <Logo variant="red-dark" />
            </Link>
            <p className="footer__desc">
              Hệ thống bán lẻ thiết bị công nghệ chính hãng, bảo hành minh bạch và giao hàng toàn quốc.
            </p>
            <ul className="footer__contact-list">
              <li>
                <CallIcon size={16} />
                <span>
                  Mua hàng &amp; Tư vấn: <strong>1800 0000</strong> (08:00 - 21:30)
                </span>
              </li>
              <li>
                <ShieldCheckIcon size={16} />
                <span>
                  Hỗ trợ &amp; Bảo hành: <strong>1800 0001</strong> (08:00 - 21:30)
                </span>
              </li>
              <li>
                <MailIcon size={16} />
                <span>support@ptechstore.com</span>
              </li>
            </ul>
            <button
              type="button"
              className="footer__ai-btn"
              onClick={() => window.dispatchEvent(new CustomEvent("ptech:open-chatbot"))}
            >
              Bạn cần tư vấn?
            </button>
          </div>

          <div className="footer__col">
            <h3 className="footer__heading">Chính sách khách hàng</h3>
            <ul className="footer__list">
              {POLICY_LINKS.map(({ label, to }) => (
                <li key={label}>
                  <Link to={to} className="footer__link">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <h3 className="footer__heading">Dịch vụ &amp; Tiện ích</h3>
            <ul className="footer__list">
              {SERVICE_LINKS.map(({ label, to }) => (
                <li key={label}>
                  <Link to={to} className="footer__link">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <h3 className="footer__heading">Thanh toán &amp; Kết nối</h3>
            <div className="footer__block">
              <span className="footer__sublabel">Phương thức thanh toán</span>
              <div className="footer__badges">
                {PAYMENT_METHODS.map((method) => (
                  <span key={method} className="footer__badge">
                    {method}
                  </span>
                ))}
              </div>
            </div>

            <div className="footer__block">
              <span className="footer__sublabel">Vận chuyển</span>
              <div className="footer__shipping">
                <TruckIcon size={16} />
                <span>Giao hàng nhanh toàn quốc</span>
              </div>
            </div>

            <div className="footer__block">
              <span className="footer__sublabel">Kết nối với chúng tôi</span>
              <div className="footer__socials">
                {SOCIAL_CHANNELS.map((channel) => (
                  <button type="button" key={channel} className="footer__social-btn">
                    {channel}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="footer__bottom">
        <div className="container footer__bottom-inner">
          <p className="footer__copyright">
            © 2026 PTechStore. Tất cả quyền được bảo lưu.
          </p>
          <div className="footer__legal">
            <Link to="/account?tab=policies" className="footer__legal-link">
              Điều khoản sử dụng
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/account?tab=policies" className="footer__legal-link">
              Chính sách bảo mật
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
