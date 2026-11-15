import {
  FILTER_CHIPS_COMMON,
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
}) {
  const renderChip = (chip) => {
    const isActive = Boolean(activeFilters[chip.id]);
    return (
      <button
        key={chip.id}
        type="button"
        className={`cat-filter-chip ${chip.isPrimary ? "is-primary" : ""} ${
          isActive ? "is-selected" : ""
        }`}
        onClick={() => onToggleFilter?.(chip.id)}
      >
        {chip.icon && renderFilterIcon(chip.icon)}
        <span>{chip.label}</span>
        {chip.hasDropdown && <span className="cat-chip-caret">∨</span>}
        {chip.hasInfo && <span className="cat-chip-info">ⓘ</span>}
      </button>
    );
  };

  return (
    <div className="cat-filter-sort-wrap">
      {/* Chọn theo tiêu chí (5 tiêu chí chung cho mọi loại sản phẩm) */}
      <div className="cat-criteria-block">
        <h2 className="cat-section-title">Chọn theo tiêu chí</h2>
        <div className="cat-chips-row">{FILTER_CHIPS_COMMON.map(renderChip)}</div>
      </div>

      {/* Sắp xếp theo */}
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

