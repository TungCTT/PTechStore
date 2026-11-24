import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Dropdown from "../../components/common/Dropdown/Dropdown";
import MegaMenu, { MegaMenuFlyout } from "../../components/home/MegaMenu/MegaMenu";
import { formatVND, resolveProductImage } from "../../components/category/categoryData";
import useClickOutside from "../../hooks/useClickOutside";
import { useAppSelector } from "../../redux/hooks";
import { esSuggestProducts } from "../../services/productService";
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
  const [suggestions, setSuggestions] = useState([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const megaRef = useRef(null);
  const searchWrapRef = useRef(null);
  const totalCartItems = useAppSelector((state) => state.cart?.totalItems || 0);

  useClickOutside(megaRef, () => setMegaOpen(false));
  useClickOutside(searchWrapRef, () => setSuggestOpen(false));

  useEffect(() => {
    const q = keyword.trim();
    if (!q) {
      setSuggestions([]);
      setSuggestLoading(false);
      return;
    }

    let cancelled = false;
    setSuggestLoading(true);
    const timer = setTimeout(async () => {
      try {
        const list = await esSuggestProducts(q, 6);
        if (!cancelled) {
          setSuggestions(Array.isArray(list) ? list : []);
        }
      } catch {
        if (!cancelled) {
          setSuggestions([]);
        }
      } finally {
        if (!cancelled) {
          setSuggestLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [keyword]);

  const handleSearch = (event) => {
    event.preventDefault();
    const q = keyword.trim();
    setSuggestOpen(false);

    if (!q) {
      navigate("/search");
      return;
    }

    if (q.toLowerCase() === "build pc") {
      navigate("/build-pc");
      return;
    }

    navigate(`/search?keyword=${encodeURIComponent(q)}`);
  };

  const handleSelectSuggestion = (productId) => {
    setSuggestOpen(false);
    navigate(`/products/${productId}`);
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

          <div className="header__search-wrap" ref={searchWrapRef}>
            <form className="header__search" onSubmit={handleSearch} role="search">
              <SearchIcon size={18} className="header__search-icon" />
              <input
                type="text"
                value={keyword}
                onChange={(event) => {
                  setKeyword(event.target.value);
                  setSuggestOpen(true);
                }}
                onFocus={() => {
                  if (keyword.trim()) setSuggestOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSuggestOpen(false);
                }}
                placeholder="Tìm kiếm Laptop, CPU, RTX, Bàn phím cơ, Chuột Gaming..."
                aria-label="Tìm kiếm sản phẩm"
                autoComplete="off"
              />
              {keyword && (
                <button
                  type="button"
                  className="header__search-clear"
                  aria-label="Xóa từ khóa"
                  onClick={() => {
                    setKeyword("");
                    setSuggestions([]);
                    setSuggestOpen(false);
                  }}
                >
                  ✕
                </button>
              )}
            </form>

            {suggestOpen && keyword.trim().length > 0 && (
              <div className="header__search-dropdown" role="listbox">
                <div className="header__search-dropdown-head">
                  <span>
                    {suggestLoading ? "Đang tìm gợi ý..." : "Sản phẩm gợi ý"}
                  </span>
                </div>

                {!suggestLoading && suggestions.length === 0 ? (
                  <div className="header__search-empty">
                    Không tìm thấy sản phẩm phù hợp cho &ldquo;{keyword.trim()}&rdquo;
                  </div>
                ) : (
                  <div className="header__search-list">
                    {suggestions.map((item, idx) => {
                      const imgUrl = resolveProductImage(
                        {
                          name: item.name,
                          category: { slug: item.categorySlug },
                          images: item.thumbnailUrl ? [{ url: item.thumbnailUrl }] : [],
                        },
                        idx
                      );
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className="header__search-item"
                          onClick={() => handleSelectSuggestion(item.id)}
                        >
                          <img
                            src={imgUrl}
                            alt={item.name}
                            className="header__search-thumb"
                          />
                          <div className="header__search-info">
                            <div className="header__search-name">{item.name}</div>
                            <div className="header__search-meta">
                              {item.brandName && <span>{item.brandName}</span>}
                              {item.brandName && item.categoryName && <span>•</span>}
                              {item.categoryName && <span>{item.categoryName}</span>}
                            </div>
                            <div className="header__search-price">
                              {formatVND(item.minPrice)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  className="header__search-view-all"
                  onClick={handleSearch}
                >
                  Xem tất cả kết quả cho &ldquo;{keyword.trim()}&rdquo; →
                </button>
              </div>
            )}
          </div>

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
