import { useState } from "react";
import { Link } from "react-router-dom";
import Dropdown from "../../components/common/Dropdown/Dropdown";
import {
  CallIcon,
  CartIcon,
  ChevronDownIcon,
  GridIcon,
  PackageIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  TruckIcon,
} from "../../components/common/Icons/Icons";
import Logo from "../../components/common/Logo/Logo";
import AccountMenu from "./AccountMenu";
import "./Header.css";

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
        Thu cũ giá ngon - <strong>Lên đời</strong> tiết kiệm
      </>
    ),
  },
];

export default function Header() {
  const [keyword, setKeyword] = useState("");

  const handleSearch = (event) => {
    event.preventDefault();
  };

  return (
    <header className="header">
      <div className="header__notibar">
        <div className="container header__notibar-inner">
          <span className="header__notibar-dot" aria-hidden="true" />
          <span>Black Friday 2026 sắp trở lại - Đăng ký ngay!</span>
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
                          <Icon size={16} />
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
                <PackageIcon size={16} />
                <span>Tra cứu đơn hàng</span>
              </button>
              <span className="header__utility-sep" aria-hidden="true">
                |
              </span>
              <button type="button" className="header__utility-link">
                <CallIcon size={16} />
                <span>1800 0000</span>
              </button>
            </div>
          </div>
        </div>

        <div className="container header__main-inner">
          <Link to="/" className="header__logo" aria-label="PTechStore - Trang chủ">
            <Logo variant="red-header" />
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
                <GridIcon size={27} />
                <span className="header__btn-label">Danh mục</span>
                <ChevronDownIcon size={24} />
              </button>
            )}
          >
            <div className="header__category-placeholder">
              Danh mục sản phẩm sẽ hiển thị tại đây.
            </div>
          </Dropdown>

          <form className="header__search" onSubmit={handleSearch} role="search">
            <SearchIcon size={27} className="header__search-icon" />
            <input
              type="text"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Bạn muốn mua gì hôm nay?"
              aria-label="Tìm kiếm sản phẩm"
            />
          </form>

          <div className="header__actions">
            <button type="button" className="header__btn">
              <span className="header__btn-label">Giỏ hàng</span>
              <CartIcon size={30} />
            </button>
            <AccountMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
