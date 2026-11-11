import { Link } from "react-router-dom";
import Logo from "../../components/common/Logo/Logo";
import {
  GiftIcon,
  ShieldCheckIcon,
  StarIcon,
  TruckIcon,
} from "../../components/common/Icons/Icons";
import "./BrandPanel.css";

const PERKS = [
  {
    icon: ShieldCheckIcon,
    title: "Kiểm tra tương thích tự động",
    description: "Lưu cấu hình Build PC và đối chiếu socket CPU, RAM DDR5, nguồn PSU",
    badge: "Tương thích",
  },
  {
    icon: StarIcon,
    title: "Hạng thành viên & tích điểm",
    description: "Mỗi đơn hàng đều được cộng điểm, thăng hạng nhận thêm ưu đãi",
    badge: "VIP",
  },
  {
    icon: GiftIcon,
    title: "Voucher linh kiện & Laptop riêng",
    description: "Nhận mã giảm giá độc quyền cho thành viên Ptech",
    badge: "Ưu đãi",
  },
  {
    icon: TruckIcon,
    title: "Theo dõi bảo hành & đơn hàng",
    description: "Tra cứu serial điện tử, trạng thái lắp ráp và vận chuyển chống sốc",
    badge: "24/7",
  },
];

export default function BrandPanel() {
  return (
    <aside className="brand-panel">
      <Link to="/" className="brand-panel__logo" aria-label="Ptech - Trang chủ">
        <Logo variant="light" size="lg" />
      </Link>

      <div className="brand-panel__body">
        <span className="brand-panel__eyebrow">PTECH ECOSYSTEM · BUILD PC & LAPTOP</span>
        <h2 className="brand-panel__title">
          Chọn đúng linh kiện.
          <br />
          <span>Build chuẩn từng cấu hình.</span>
        </h2>
        <p className="brand-panel__desc">
          Đăng nhập vào hệ thống Ptech để lưu danh sách cấu hình PC, nhận tư vấn từ kỹ sư phần cứng
          và quản lý bảo hành chính hãng.
        </p>

        <ul className="brand-panel__perks">
          {PERKS.map(({ icon: Icon, title, description, badge }) => (
            <li key={title} className="brand-panel__perk">
              <span className="brand-panel__perk-icon">
                <Icon size={18} />
              </span>
              <div className="brand-panel__perk-text">
                <strong>{title}</strong>
                <span>{description}</span>
              </div>
              <span className="brand-panel__perk-badge">{badge}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="brand-panel__foot">© 2026 Ptech · Hệ thống Laptop & Linh kiện chính hãng</p>
    </aside>
  );
}
