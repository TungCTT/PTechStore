import {
  CallIcon,
  MailIcon,
  ShieldCheckIcon,
  TruckIcon,
} from "../../components/common/Icons/Icons";
import Logo from "../../components/common/Logo/Logo";
import "./Footer.css";

const POLICY_LINKS = [
  "Chính sách đổi trả (1 đổi 1 trong 7 ngày)",
  "Chính sách hoàn tiền",
  "Chính sách thanh toán & VNPay",
  "Chính sách bảo hành chính hãng",
  "Chính sách bảo mật thông tin",
];

const SERVICE_LINKS = [
  "Tra cứu đơn hàng",
  "Khuyến mãi đang diễn ra",
  "Kho Voucher ưu đãi",
  "Hạng thành viên & Tích điểm",
  "Tài khoản của tôi",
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
            <div className="footer__logo">
              <Logo variant="red-dark" />
            </div>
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
              {POLICY_LINKS.map((label) => (
                <li key={label}>
                  <button type="button" className="footer__link">
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <h3 className="footer__heading">Dịch vụ &amp; Tiện ích</h3>
            <ul className="footer__list">
              {SERVICE_LINKS.map((label) => (
                <li key={label}>
                  <button type="button" className="footer__link">
                    {label}
                  </button>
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
            <button type="button" className="footer__legal-link">
              Điều khoản sử dụng
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className="footer__legal-link">
              Chính sách bảo mật
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
