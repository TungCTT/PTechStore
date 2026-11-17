import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LAPTOP_MEGA_DATA,
  MOUSE_KB_MEGA_DATA,
  PC_PARTS_MEGA_DATA,
  PHONE_MEGA_DATA,
  SIDEBAR_MENU_ITEMS,
} from "../megaMenuData";
import "./MegaMenu.css";

const renderSidebarIcon = (icon) => {
  switch (icon) {
    case "phone":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="6" y="2" width="12" height="20" rx="2.5" />
          <path d="M12 18h.01" />
        </svg>
      );
    case "laptop":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M2 20h20" />
        </svg>
      );
    case "pc":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="2" y="4" width="12" height="10" rx="1.5" />
          <path d="M5 18h6M8 14v4" />
          <rect x="17" y="4" width="5" height="14" rx="1" />
        </svg>
      );
    case "mouse":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="6" y="3" width="12" height="18" rx="6" />
          <path d="M12 7v4" />
        </svg>
      );
    case "audio":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </svg>
      );
    case "watch":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="6" />
          <polyline points="12 9 12 12 13.5 13.5" />
          <path d="M9 2h6l1 4H8l1-4zM9 22h6l1-4H8l1 4z" />
        </svg>
      );
    case "appliance":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10z" />
          <path d="M9 21V12h6v9" />
        </svg>
      );
    case "tv":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="2" y="5" width="20" height="13" rx="2" />
          <path d="M8 21h8M12 18v3" />
        </svg>
      );
    case "trade":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <polyline points="17 1 21 5 17 9" />
          <path d="M3 11V9a4 4 0 0 1 4-4h14" />
          <polyline points="7 23 3 19 7 15" />
          <path d="M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
      );
    case "used":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M21 8v13H3V8" />
          <path d="M1 3h22v5H1zM10 12h4" />
        </svg>
      );
    case "promo":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="9" />
          <path d="M9 15l6-6M9.5 9.5h.01M14.5 14.5h.01" />
        </svg>
      );
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 8h4v4H7zM14 8h3M14 12h3M7 16h10" />
        </svg>
      );
  }
};

const buildPriceUrl = (categorySlug, range) => {
  const params = new URLSearchParams();
  if (range.minPrice != null) params.set("minPrice", String(range.minPrice));
  if (range.maxPrice != null) params.set("maxPrice", String(range.maxPrice));
  if (range.label) params.set("priceLabel", range.label);
  return `/category/${categorySlug}?${params.toString()}`;
};

function BrandAndPriceSection({
  categorySlug,
  brandTitle = "Thương hiệu",
  priceTitle = "Phân khúc giá",
  brands = [],
  priceRanges = [],
  onClose,
}) {
  return (
    <div className="mega-brand-price-wrap">
      <div className="mega-col">
        <h4 className="mega-col-title">{brandTitle}</h4>
        <div className="mega-brand-grid">
          {brands.map((b) => (
            <Link
              key={b.id}
              to={`/category/${categorySlug}/${b.id}`}
              className="mega-brand-card"
              onClick={onClose}
              style={{
                color: b.color || "#111827",
                fontWeight: b.fontWeight || 700,
                fontStyle: b.fontStyle || "normal",
                letterSpacing: b.letterSpacing || "normal",
              }}
            >
              {b.label}
            </Link>
          ))}
        </div>

        <h4 className="mega-col-title mega-col-title--spaced">{priceTitle}</h4>
        <div className="mega-tag-grid">
          {priceRanges.map((range) => (
            <Link
              key={range.label}
              to={buildPriceUrl(categorySlug, range)}
              className="mega-text-pill"
              onClick={onClose}
            >
              {range.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MegaMenuFlyout({ activeItemId, onClose }) {
  const [hoveredChildSlug, setHoveredChildSlug] = useState(null);

  useEffect(() => {
    setHoveredChildSlug(null);
  }, [activeItemId]);

  if (!activeItemId) return null;

  // 1. Điện thoại: Chỉ hiển thị Thương hiệu & Phân khúc giá
  if (activeItemId === "phone") {
    return (
      <div className="mega-flyout">
        <BrandAndPriceSection
          categorySlug={PHONE_MEGA_DATA.categorySlug}
          brandTitle="Thương hiệu"
          priceTitle="Phân khúc giá"
          brands={PHONE_MEGA_DATA.brands}
          priceRanges={PHONE_MEGA_DATA.priceRanges}
          onClose={onClose}
        />
      </div>
    );
  }

  // 2. Laptop: Chỉ hiển thị Thương hiệu & Phân khúc giá
  if (activeItemId === "laptop") {
    return (
      <div className="mega-flyout">
        <BrandAndPriceSection
          categorySlug={LAPTOP_MEGA_DATA.categorySlug}
          brandTitle="Thương hiệu"
          priceTitle="Phân khúc giá"
          brands={LAPTOP_MEGA_DATA.brands}
          priceRanges={LAPTOP_MEGA_DATA.priceRanges}
          onClose={onClose}
        />
      </div>
    );
  }

  // 3. & 4. Nhóm nhiều category con ("Linh kiện, Màn hình" và "Chuột, Bàn phím"):
  // Chỉ hiển thị các category con. Khi di chuột vào từng category con thì hiện Thương hiệu & Phân khúc giá của nó.
  if (activeItemId === "pc-parts" || activeItemId === "mouse-kb") {
    const groupData =
      activeItemId === "pc-parts" ? PC_PARTS_MEGA_DATA : MOUSE_KB_MEGA_DATA;
    const hoveredChild = groupData.categories.find(
      (c) => c.slug === hoveredChildSlug
    );

    return (
      <div className="mega-flyout">
        <div className="mega-flyout-grid mega-flyout-grid--two">
          <div className="mega-col">
            <h4 className="mega-col-title mega-col-title--static">
              {groupData.title}
            </h4>
            <div className="mega-parts-grid">
              {groupData.categories.map((cat) => {
                const isChildActive = hoveredChildSlug === cat.slug;
                return (
                  <Link
                    key={cat.slug}
                    to={`/category/${cat.slug}`}
                    className={`mega-part-card ${
                      isChildActive ? "is-active" : ""
                    }`}
                    onMouseEnter={() => setHoveredChildSlug(cat.slug)}
                    onClick={onClose}
                  >
                    <img src={cat.image} alt={cat.label} />
                    <span>{cat.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {hoveredChild && (
            <div className="mega-col mega-col--sub-detail">
              <BrandAndPriceSection
                categorySlug={hoveredChild.slug}
                brandTitle={`Thương hiệu ${hoveredChild.label}`}
                priceTitle={`Phân khúc giá ${hoveredChild.label}`}
                brands={hoveredChild.brands}
                priceRanges={hoveredChild.priceRanges}
                onClose={onClose}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}

export default function MegaMenu({
  activeItemId,
  onHoverItem,
  onSelectItem,
}) {
  const navigate = useNavigate();

  const handleItemClick = (item) => {
    if (item.disabled) return;
    if (!item.isGroupOnly && item.categorySlug) {
      navigate(`/category/${item.categorySlug}`);
      onSelectItem?.(item);
    } else if (item.hasMegaMenu) {
      onHoverItem?.(item.id);
    }
  };

  return (
    <aside className="mega-sidebar" aria-label="Danh mục sản phẩm">
      <ul className="mega-sidebar-list">
        {SIDEBAR_MENU_ITEMS.map((item) => {
          const isActive = activeItemId === item.id;
          return (
            <li key={item.id}>
              <button
                type="button"
                className={`mega-sidebar-item ${isActive ? "is-active" : ""} ${
                  item.disabled ? "is-disabled-visual" : ""
                }`}
                onMouseEnter={() => {
                  if (item.hasMegaMenu) {
                    onHoverItem?.(item.id);
                  } else {
                    onHoverItem?.(null);
                  }
                }}
                onClick={() => handleItemClick(item)}
              >
                <span className="mega-sidebar-left">
                  <span className="mega-sidebar-icon">
                    {renderSidebarIcon(item.icon)}
                  </span>
                  <span className="mega-sidebar-label">{item.label}</span>
                </span>
                <span className="mega-sidebar-chevron">›</span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
