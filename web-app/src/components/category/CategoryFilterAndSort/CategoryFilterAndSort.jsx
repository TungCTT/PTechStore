import { useRef, useState } from "react";
import useClickOutside from "../../../hooks/useClickOutside";
import {
  FILTER_CHIPS_COMMON,
  PRICE_RANGE_OPTIONS,
  SORT_OPTIONS,
} from "../categoryData";
import "./CategoryFilterAndSort.css";

const renderFilterIcon = (icon) => {
  switch (icon) {
    case "funnel":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
        </svg>
      );
    case "truck":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="1" y="3" width="15" height="13" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
      );
    case "sparkles":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
        </svg>
      );
    case "price":
      return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M9.5 10.5h5M9.5 13.5h5" />
        </svg>
      );
    default:
      return null;
  }
};

export default function CategoryFilterAndSort({
  activeFilters = {},
  onToggleFilter,
  activeSort = "popular",
  onSelectSort,
  selectedPriceRange = "all",
  onSelectPriceRange,
  brandOptions = [],
  selectedBrand = "all",
  onSelectBrand,
  hideInStock = false,
  hideBrand = false,
  onResetFilters,
}) {
  const [openMenu, setOpenMenu] = useState(null); // "by-price" | "brand" | null
  const chipsWrapRef = useRef(null);

  useClickOutside(chipsWrapRef, () => setOpenMenu(null));

  const visibleChips = FILTER_CHIPS_COMMON.filter((chip) => {
    if (hideInStock && chip.id === "in-stock") return false;
    if (hideBrand && chip.id === "brand") return false;
    if (chip.id === "brand" && brandOptions.length === 0) return false;
    return true;
  });

  const currentPriceOption = PRICE_RANGE_OPTIONS.find(
    (opt) => opt.id === selectedPriceRange
  );
  const currentBrandOption = brandOptions.find(
    (b) => b.id?.toLowerCase() === selectedBrand?.toLowerCase()
  );

  const activeCount =
    (activeFilters["in-stock"] ? 1 : 0) +
    (activeFilters["new-arrival"] ? 1 : 0) +
    (selectedPriceRange && selectedPriceRange !== "all" ? 1 : 0) +
    (selectedBrand && selectedBrand !== "all" ? 1 : 0);

  const handleChipClick = (chip) => {
    if (chip.id === "by-price" || chip.id === "brand") {
      setOpenMenu((prev) => (prev === chip.id ? null : chip.id));
      return;
    }
    if (chip.id === "filter-all") {
      setOpenMenu(null);
      if (activeCount > 0 && onResetFilters) {
        onResetFilters();
      }
      return;
    }
    setOpenMenu(null);
    onToggleFilter?.(chip.id);
  };

  const renderChip = (chip) => {
    let isSelected = Boolean(activeFilters[chip.id]);
    let label = chip.label;

    if (chip.id === "by-price") {
      isSelected = Boolean(selectedPriceRange && selectedPriceRange !== "all");
      if (isSelected && currentPriceOption) {
        label = currentPriceOption.label;
      }
    }

    if (chip.id === "brand") {
      isSelected = Boolean(selectedBrand && selectedBrand !== "all");
      if (isSelected && currentBrandOption) {
        label = `Hãng: ${currentBrandOption.label}`;
      }
    }

    return (
      <div key={chip.id} className="cat-chip-anchor">
        <button
          type="button"
          className={`cat-filter-chip ${chip.isPrimary ? "is-primary" : ""} ${
            isSelected || openMenu === chip.id ? "is-selected" : ""
          }`}
          onClick={() => handleChipClick(chip)}
        >
          {chip.icon && renderFilterIcon(chip.icon)}
          <span>{label}</span>
          {chip.id === "filter-all" && activeCount > 0 && (
            <span className="cat-chip-badge">{activeCount}</span>
          )}
          {chip.hasDropdown && <span className="cat-chip-caret">∨</span>}
          {chip.hasInfo && <span className="cat-chip-info">ⓘ</span>}
        </button>

        {chip.id === "by-price" && openMenu === "by-price" && (
          <div className="cat-filter-popover" role="menu">
            <div className="cat-filter-popover__title">Chọn khoảng giá</div>
            <div className="cat-filter-popover__grid">
              {PRICE_RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`cat-popover-option ${
                    selectedPriceRange === opt.id ? "is-active" : ""
                  }`}
                  onClick={() => {
                    onSelectPriceRange?.(opt.id);
                    setOpenMenu(null);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {chip.id === "brand" && openMenu === "brand" && (
          <div className="cat-filter-popover cat-filter-popover--brand" role="menu">
            <div className="cat-filter-popover__title">Chọn hãng sản xuất</div>
            <div className="cat-filter-popover__grid">
              {brandOptions.map((brand) => (
                <button
                  key={brand.id}
                  type="button"
                  className={`cat-popover-option ${
                    selectedBrand?.toLowerCase() === brand.id?.toLowerCase()
                      ? "is-active"
                      : ""
                  }`}
                  onClick={() => {
                    onSelectBrand?.(brand.id);
                    setOpenMenu(null);
                  }}
                >
                  {brand.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="cat-filter-sort-wrap">
      <div className="cat-criteria-block" ref={chipsWrapRef}>
        <h2 className="cat-section-title">Chọn theo tiêu chí</h2>
        <div className="cat-chips-row">
          {visibleChips.map(renderChip)}
          {activeCount > 0 && onResetFilters && (
            <button
              type="button"
              className="cat-filter-reset-btn"
              onClick={() => {
                setOpenMenu(null);
                onResetFilters();
              }}
            >
              Xóa bộ lọc ✕
            </button>
          )}
        </div>
      </div>

      <div className="cat-sort-row">
        <h2 className="cat-section-title cat-sort-title">Sắp xếp theo</h2>
        <div className="cat-sort-pills">
          {SORT_OPTIONS.map((opt) => {
            const isActive = activeSort === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`cat-sort-pill ${isActive ? "is-active" : ""}`}
                onClick={() => onSelectSort?.(opt.id)}
              >
                {opt.icon === "star" && <span>☆</span>}
                {opt.icon === "percent" && <span>⚙</span>}
                {opt.icon === "asc" && <span>↑↓</span>}
                {opt.icon === "desc" && <span>↓↑</span>}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
