import { useState } from "react";
import { Link } from "react-router-dom";
import Dropdown from "../../components/common/Dropdown/Dropdown";
import DropdownItem from "../../components/common/Dropdown/DropdownItem";
import {
  CallIcon,
  CartIcon,
  ChevronDownIcon,
  GridIcon,
  MapPinIcon,
  PackageIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  TruckIcon,
} from "../../components/common/Icons/Icons";
import Logo from "../../components/common/Logo/Logo";
import AccountMenu from "./AccountMenu";
import "./Header.css";

const PERKS = [
  { icon: ShieldCheckIcon, text: "Sản phẩm chính hãng, bảo hành rõ ràng" },
  { icon: TruckIcon, text: "Giao hàng nhanh toàn quốc" },
  { icon: RefreshIcon, text: "Đổi trả dễ dàng" },
];

const QUICK_LINKS = [
  { icon: MapPinIcon, text: "Hệ thống cửa hàng" },
  { icon: PackageIcon, text: "Tra cứu đơn hàng" },
  { icon: CallIcon, text: "Hỗ trợ 24/7" },
];

const CATEGORIES = [
  "Điện thoại",
  "Laptop",
  "Máy tính bảng",
  "Âm thanh",
  "Đồng hồ thông minh",
  "Phụ kiện",
  "PC & Màn hình",
  "Khuyến mãi",
];

export default function Header() {
  const [keyword, setKeyword] = useState("");

  const handleSearch = (event) => {
    event.preventDefault();
  };

  return (
    <header className="header">
      <div className="header__topbar">
        <div className="container header__topbar-inner">
          <ul className="header__topbar-list header__perks">
            {PERKS.map(({ icon: Icon, text }) => (
              <li key={text}>
                <Icon size={14} />
                {text}
              </li>
            ))}
          </ul>
          <ul className="header__topbar-list">
            {QUICK_LINKS.map(({ icon: Icon, text }) => (
              <li key={text}>
                <button type="button" className="header__quicklink">
                  <Icon size={14} />
                  {text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="header__main">
        <div className="container header__main-inner">
          <Link to="/" className="header__logo" aria-label="PTechStore - Trang chủ">
            <Logo variant="light" />
          </Link>

          <Dropdown
            panelClassName="header__category-panel"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                className="header__btn header__btn--glass"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggle}
              >
                <GridIcon size={18} />
                <span className="header__btn-label">Danh mục</span>
                <ChevronDownIcon size={16} />
              </button>
            )}
          >
            {CATEGORIES.map((category) => (
              <DropdownItem key={category}>{category}</DropdownItem>
            ))}
          </Dropdown>

          <form className="header__search" onSubmit={handleSearch} role="search">
            <SearchIcon size={18} />
            <input
              type="text"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Bạn đang tìm sản phẩm công nghệ nào?"
              aria-label="Tìm kiếm sản phẩm"
            />
            <button type="submit" className="header__search-btn">
              Tìm kiếm
            </button>
          </form>

          <div className="header__actions">
            <button type="button" className="header__btn">
              <CartIcon size={20} />
              <span className="header__btn-label">Giỏ hàng</span>
            </button>
            <AccountMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
