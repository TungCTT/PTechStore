import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  GROUP_MEGA_CONFIGS,
  SIDEBAR_MENU_ITEMS,
  SINGLE_MEGA_CONFIGS,
} from "../megaMenuData";
import "./MegaMenu.css";

const renderSidebarIcon = (icon) => {
  switch (icon) {
    case "laptop":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M2 20h20" />
        </svg>
      );
    case "cpu":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <rect x="9" y="9" width="6" height="6" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </svg>
      );
    case "main":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <rect x="7" y="7" width="6" height="6" rx="1" />
          <path d="M17 7v4M17 14v3M7 17h6" />
        </svg>
      );
    case "vga":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <circle cx="9" cy="12" r="3" />
          <circle cx="16" cy="12" r="2.5" />
          <path d="M6 18v2M12 18v2" />
        </svg>
      );
    case "ram":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="2" y="7" width="20" height="8" rx="1.5" />
          <path d="M6 15v3M10 15v3M14 15v3M18 15v3M6 10h2M11 10h2M16 10h2" />
        </svg>
      );
    case "storage":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <circle cx="12" cy="10" r="3.5" />
          <path d="M8 17h8" />
        </svg>
      );
    case "case":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="6" y="2" width="12" height="20" rx="2" />
          <path d="M10 6h4M10 10h4" />
          <circle cx="12" cy="16" r="1.5" />
        </svg>
      );
    case "cooling":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 3c2 2 2 5 0 7M21 12c-2 2-5 2-7 0M12 21c-2-2-2-5 0-7M3 12c2-2 5-2 7 0" />
        </svg>
      );
    case "monitor":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="2" y="4" width="20" height="13" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      );
    case "mouse":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="6" y="3" width="12" height="18" rx="6" />
          <path d="M12 7v4" />
        </svg>
      );
    case "build":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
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

  const singleConfig = SINGLE_MEGA_CONFIGS[activeItemId];
  if (singleConfig) {
    return (
      <div className="mega-flyout">
        <BrandAndPriceSection
          categorySlug={singleConfig.categorySlug}
          brandTitle={singleConfig.brandTitle || "Thương hiệu"}
          priceTitle={singleConfig.priceTitle || "Phân khúc giá"}
          brands={singleConfig.brands}
          priceRanges={singleConfig.priceRanges}
          onClose={onClose}
        />
      </div>
    );
  }

  const groupData = GROUP_MEGA_CONFIGS[activeItemId];
  if (groupData) {
    const effectiveChildSlug = hoveredChildSlug || groupData.categories[0]?.slug;
    const hoveredChild =
      groupData.categories.find((c) => c.slug === effectiveChildSlug) ||
      groupData.categories[0];

    return (
      <div className="mega-flyout">
        <div className="mega-flyout-grid mega-flyout-grid--two">
          <div className="mega-col">
            <h4 className="mega-col-title mega-col-title--static">
              {groupData.title}
            </h4>
            <div className="mega-parts-grid">
              {groupData.categories.map((cat) => {
                const isChildActive = effectiveChildSlug === cat.slug;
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
    if (item.customPath) {
      navigate(item.customPath);
      onSelectItem?.(item);
      return;
    }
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
