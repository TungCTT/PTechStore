import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Dropdown from "../../components/common/Dropdown/Dropdown";
import MegaMenu, { MegaMenuFlyout } from "../../components/home/MegaMenu/MegaMenu";
import useClickOutside from "../../hooks/useClickOutside";
import { useAppSelector } from "../../redux/hooks";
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

const PROVI_LIST = [
  "Hồ Chí Minh",
  "Hà Nội",
  "Đà Nẵng",
  "Hải Phòng",
  "Cần Thơ",
  "Bình Dương",
  "Đồng Nai",
];

const UTILITY_PERKS = [
  {
    icon: ShieldCheckIcon,
    content: (
      <>
        Sản phẩm <strong>Chính hãng - Xuất VAT</strong> đầy đủ
      </>
    ),
  },
  {
    icon: TruckIcon,
    content: (
      <>
        Giao nhanh - <strong>Miễn phí</strong> cho đơn 300k
      </>
    ),
  },
  {
    icon: RefreshIcon,
    content: (
      <>
        Build PC theo yêu cầu - <strong>Miễn phí lắp ráp</strong>
      </>
    ),
  },
];

export default function Header() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [province, setProvince] = useState("Hồ Chí Minh");
  const [megaOpen, setMegaOpen] = useState(false);
  const [activeMegaItem, setActiveMegaItem] = useState("laptop");
  const megaRef = useRef(null);
  const totalCartItems = useAppSelector((state) => state.cart?.totalItems || 0);

  useClickOutside(megaRef, () => setMegaOpen(false));

  const handleSearch = (event) => {
    event.preventDefault();
    const q = keyword.trim();
    const lower = q.toLowerCase();

    if (!q) {
      navigate("/category/laptop");
      return;
    }

    if (lower.includes("build")) {
      navigate("/build-pc");
      return;
    }
    if (lower.includes("cpu") || lower.includes("intel") || lower.includes("ryzen")) {
      navigate(`/category/cpu?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("main")) {
      navigate(`/category/main?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("vga") || lower.includes("rtx") || lower.includes("card")) {
      navigate(`/category/vga?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("ram")) {
      navigate(`/category/ram?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("hdd")) {
      navigate(`/category/o-cung-hdd?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("ssd") || lower.includes("ổ cứng")) {
      navigate(`/category/o-cung-ssd?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("case")) {
      navigate(`/category/case?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("nguồn") || lower.includes("psu")) {
      navigate(`/category/nguon?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("tản nhiệt")) {
      navigate(`/category/tan-nhiet-cpu?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("màn hình") || lower.includes("monitor")) {
      navigate(`/category/man-hinh?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("chuột") || lower.includes("mouse")) {
      navigate(`/category/chuot?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("bàn phím") || lower.includes("keyboard")) {
      navigate(`/category/ban-phim?keyword=${encodeURIComponent(q)}`);
      return;
    }
    if (lower.includes("tai nghe")) {
      navigate(`/category/tai-nghe?keyword=${encodeURIComponent(q)}`);
      return;
    }

    navigate(`/category/laptop?keyword=${encodeURIComponent(q)}`);
  };

  return (
    <header className="header">
      <div className="header__notibar">
        <div className="container header__notibar-inner">
          <span className="header__notibar-dot" aria-hidden="true" />
          <span>Black Friday 2026 sắp trở lại – Đăng ký ngay!</span>
        </div>
      </div>

      <div className="header__main">
        <div className="header__utility">
          <div className="container header__utility-inner">
            <div className="header__marquee">
              <div className="header__marquee-track">
                {[0, 1].map((copyIndex) => (
                  <div
                    key={copyIndex}
                    className="header__marquee-group"
                    aria-hidden={copyIndex === 1}
                  >
                    {UTILITY_PERKS.map(({ icon: Icon, content }, itemIndex) => (
                      <span key={itemIndex} className="header__marquee-entry">
                        <span className="header__marquee-item">
                          <Icon size={14} />
                          <span>{content}</span>
                        </span>
                        <span className="header__marquee-dot" aria-hidden="true">
                          •
                        </span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="header__utility-actions">
              <button type="button" className="header__utility-link">
                <MapPinIcon size={14} />
                <span>Cửa hàng gần bạn</span>
              </button>
              <span className="header__utility-sep" aria-hidden="true">
                |
              </span>
              <button type="button" className="header__utility-link">
                <PackageIcon size={14} />
                <span>Tra cứu đơn hàng</span>
              </button>
              <span className="header__utility-sep" aria-hidden="true">
                |
              </span>
              <button type="button" className="header__utility-link">
                <CallIcon size={14} />
                <span>1800 2097</span>
              </button>
            </div>
          </div>
        </div>

        <div className="container header__main-inner">
          <Link to="/" className="header__logo" aria-label="PTechStore - Trang chủ">
            <Logo variant="red-header" />
          </Link>

          <div className="header__mega-wrap" ref={megaRef}>
            <button
              type="button"
              className="header__btn header__btn--glass"
              aria-haspopup="menu"
              aria-expanded={megaOpen}
              onClick={() => setMegaOpen((prev) => !prev)}
            >
              <GridIcon size={18} />
              <span className="header__btn-label">Danh mục</span>
              <ChevronDownIcon size={16} />
            </button>

            {megaOpen && (
              <div
                className="header__mega-overlay container"
                onMouseLeave={() => setActiveMegaItem("laptop")}
              >
                <div className="header__mega-sidebar">
                  <MegaMenu
                    activeItemId={activeMegaItem}
                    onHoverItem={(id) => id && setActiveMegaItem(id)}
                    onSelectItem={() => setMegaOpen(false)}
                  />
                </div>
                <div className="header__mega-flyout">
                  <MegaMenuFlyout
                    activeItemId={activeMegaItem}
                    onClose={() => setMegaOpen(false)}
                  />
                </div>
              </div>
            )}
          </div>

          <Dropdown
            panelClassName="header__location-panel"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                className="header__btn header__btn--glass header__btn--location"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggle}
              >
                <MapPinIcon size={17} />
                <span className="header__btn-label">{province}</span>
                <ChevronDownIcon size={15} />
              </button>
            )}
          >
            <div className="header__location-list">
              {PROVI_LIST.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`header__location-item ${
                    province === item ? "is-active" : ""
                  }`}
                  onClick={() => setProvince(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </Dropdown>

          <form className="header__search" onSubmit={handleSearch} role="search">
            <SearchIcon size={18} className="header__search-icon" />
            <input
              type="text"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm kiếm Laptop, CPU, RTX, Bàn phím cơ, Chuột Gaming..."
              aria-label="Tìm kiếm sản phẩm"
            />
          </form>

          <div className="header__actions">
            <Link to="/cart" className="header__btn header__btn--cart">
              <span className="header__btn-label">Giỏ hàng</span>
              <span className="header__cart-icon-wrap">
                <CartIcon size={20} />
                <span className="header__cart-badge">{totalCartItems}</span>
              </span>
            </Link>
            <AccountMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
