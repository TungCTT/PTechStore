import { useState } from "react";
import { Link } from "react-router-dom";
import Dropdown from "../../components/common/Dropdown/Dropdown";
import {
  CartIcon,
  ChevronDownIcon,
  GridIcon,
  SearchIcon,
} from "../../components/common/Icons/Icons";
import Logo from "../../components/common/Logo/Logo";
import AccountMenu from "./AccountMenu";
import "./Header.css";

export default function Header() {
  const [keyword, setKeyword] = useState("");

  const handleSearch = (event) => {
    event.preventDefault();
  };

  return (
    <header className="header">
      <div className="header__main">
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
