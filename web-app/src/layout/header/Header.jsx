import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CartIcon, SearchIcon } from "../../components/common/Icons/Icons";
import Logo from "../../components/common/Logo/Logo";
import AccountMenu from "./AccountMenu";
import "./Header.css";

const NAV_ITEMS = [
  { label: "Cửa Hàng", href: "/#cua-hang" },
  { label: "Laptop", href: "/#laptop" },
  { label: "CPU", href: "/#cpu" },
  { label: "RAM", href: "/#ram" },
  { label: "Màn Hình", href: "/#man-hinh" },
  { label: "Case", href: "/#case" },
  { label: "Linh Kiện", href: "/#linh-kien" },
  { label: "Build PC", href: "/#build" },
  { label: "Hỗ Trợ", href: "#ho-tro" },
];

export default function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (!keyword.trim()) return;
    if (location.pathname !== "/") {
      navigate(`/?q=${encodeURIComponent(keyword.trim())}#san-pham`);
    } else {
      window.dispatchEvent(
        new CustomEvent("nexo:search", { detail: { keyword: keyword.trim() } })
      );
      const catalogEl = document.getElementById("san-pham");
      if (catalogEl) catalogEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="header">
      <nav aria-label="Điều hướng chính" className="container header__nav">
        <Link to="/" className="header__logo" aria-label="Ptech, trang chủ">
          <Logo variant="dark" />
        </Link>

        <div className="header__links">
          {NAV_ITEMS.map((item) => (
            <a key={item.label} href={item.href} className="header__link">
              {item.label}
            </a>
          ))}
        </div>

        <div className="header__actions">
          <form
            className={`header__search${searchOpen ? " header__search--open" : ""}`}
            onSubmit={handleSearchSubmit}
            role="search"
          >
            <button
              type="button"
              className="header__icon-btn"
              aria-label="Tìm kiếm"
              onClick={() => setSearchOpen((prev) => !prev)}
            >
              <SearchIcon size={19} />
            </button>
            <input
              type="search"
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value);
                window.dispatchEvent(
                  new CustomEvent("nexo:search", { detail: { keyword: event.target.value } })
                );
              }}
              placeholder="Tìm Laptop, RTX 4060, RAM DDR5..."
              aria-label="Tìm kiếm sản phẩm"
            />
          </form>

          <a
            href="/#san-pham"
            className="header__icon-btn header__cart-btn"
            aria-label="Giỏ hàng"
            title="Giỏ hàng"
          >
            <CartIcon size={19} />
            <span className="header__cart-badge">2</span>
          </a>

          <AccountMenu />
        </div>
      </nav>
    </header>
  );
}
