import { Link } from "react-router-dom";
import Logo from "../../components/common/Logo/Logo";
import {
  GiftIcon,
  ShieldCheckIcon,
  StarIcon,
  TruckIcon,
} from "../../components/common/Icons/Icons";
import AuthIllustration from "./AuthIllustration";
import "./BrandPanel.css";

const PERKS = [
  {
    icon: StarIcon,
    title: "Hạng thành viên & tích điểm",
    description: "Mỗi đơn hàng đều được cộng điểm, thăng hạng nhận thêm ưu đãi",
  },
  {
    icon: GiftIcon,
    title: "Voucher & khuyến mãi riêng",
    description: "Nhận mã giảm giá dành riêng cho thành viên PTechStore",
  },
  {
    icon: TruckIcon,
    title: "Theo dõi đơn hàng dễ dàng",
    description: "Cập nhật trạng thái từ lúc đặt đến khi giao tận nơi",
  },
  {
    icon: ShieldCheckIcon,
    title: "Sản phẩm chính hãng",
    description: "Nguồn hàng rõ ràng, bảo hành minh bạch",
  },
];

export default function BrandPanel() {
  return (
    <aside className="brand-panel">
      <Link to="/" className="brand-panel__logo" aria-label="PTechStore - Trang chủ">
        <Logo variant="light" size="lg" />
      </Link>

      <div>
        <span className="brand-panel__eyebrow">
          <StarIcon size={14} /> Thành viên PTech
        </span>
        <h2 className="brand-panel__title">
          Công nghệ đỉnh cao,
          <br />
          <em>ưu đãi dành riêng cho bạn</em>
        </h2>
        <p className="brand-panel__desc">
          Tạo tài khoản PTechStore để mua sắm nhanh hơn, tích điểm mỗi đơn hàng và không bỏ lỡ
          những deal công nghệ hấp dẫn.
        </p>

        <ul className="brand-panel__perks">
          {PERKS.map(({ icon: Icon, title, description }) => (
            <li key={title} className="brand-panel__perk">
              <span className="brand-panel__perk-icon">
                <Icon size={20} />
              </span>
              <div>
                <strong>{title}</strong>
                <span>{description}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <AuthIllustration />
    </aside>
  );
}
