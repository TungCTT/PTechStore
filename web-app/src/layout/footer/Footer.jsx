import Logo from "../../components/common/Logo/Logo";
import "./Footer.css";

const PRODUCT_LINKS = [
  { label: "Laptop", href: "/#laptop" },
  { label: "CPU", href: "/#cpu" },
  { label: "RAM", href: "/#ram" },
  { label: "Màn hình", href: "/#man-hinh" },
  { label: "Case & Nguồn", href: "/#case" },
  { label: "Card đồ họa", href: "/#linh-kien" },
];

const SUPPORT_LINKS = [
  { label: "Chính sách bảo hành", href: "#ho-tro" },
  { label: "Chính sách đổi trả", href: "#ho-tro" },
  { label: "Hướng dẫn trả góp", href: "#ho-tro" },
  { label: "Tư vấn Build PC", href: "/#build" },
  { label: "Liên hệ chuyên gia", href: "#ho-tro" },
];

export default function Footer() {
  return (
    <footer id="ho-tro" className="footer">
      <div className="container footer__top">
        <div className="footer__brand">
          <Logo variant="dark" />
          <p className="footer__tagline">
            Laptop và linh kiện PC chính hãng, tư vấn build chuẩn theo từng nhu cầu sử dụng.
          </p>
        </div>

        <div className="footer__columns">
          <div className="footer__col">
            <p className="footer__col-title">Sản phẩm</p>
            {PRODUCT_LINKS.map((link) => (
              <a key={link.label} href={link.href} className="footer__link">
                {link.label}
              </a>
            ))}
          </div>

          <div className="footer__col">
            <p className="footer__col-title">Hỗ trợ</p>
            {SUPPORT_LINKS.map((link) => (
              <a key={link.label} href={link.href} className="footer__link">
                {link.label}
              </a>
            ))}
          </div>

          <div className="footer__col footer__col--store">
            <p className="footer__col-title">Cửa hàng</p>
            <p className="footer__info">Showroom: Khu Công Nghệ Cao, TP. Thủ Đức, TP.HCM</p>
            <p className="footer__info">Hotline kỹ thuật: 1900 6868 (Miễn phí)</p>
            <p className="footer__info">Giờ mở cửa: 08:30 – 21:30 (Thứ 2 – Chủ Nhật)</p>
          </div>
        </div>
      </div>

      <div className="container footer__bottom">
        <p className="footer__copyright">© 2026 Ptech. Bảo lưu mọi quyền.</p>
        <div className="footer__badges">
          <span className="footer__badge">Chính hãng 100%</span>
          <span className="footer__badge">Trả góp 0%</span>
          <span className="footer__badge">Build PC chuẩn socket</span>
        </div>
      </div>
    </footer>
  );
}
