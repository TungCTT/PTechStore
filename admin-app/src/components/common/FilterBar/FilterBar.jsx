import React, { useState, useRef } from "react";
import useClickOutside from "../../../hooks/useClickOutside";
import { OPERATORS, getDefaultOperator } from "../../../utils/filterConditions";
import { IconSearch } from "../Icons/Icons";
import "./FilterBar.css";

/**
 * Bộ lọc tìm kiếm nhanh và nâng cao:
 * - Hàng trên: Nút thu/mở nâng cao + Ô tìm kiếm, Select trạng thái,
 *   Chip Multi-Select (có dấu x xóa từng chip), Công tắc + Checkbox nhanh.
 * - Khung nâng cao 2 cột: Trường | Toán tử (Chứa, Nhỏ hơn, Bằng...) | Giá trị.
 * - Hàng nút: SEARCH | CANCEL | CLEAR.
 */
function FilterBar({
  searchLabel = "Tìm kiếm nhanh theo các cột chính",
  searchPlaceholder = "Search",
  searchValue = "",
  onSearchChange,
  statusLabel = "Trạng thái",
  statusOptions = [],
  statusValue = "",
  onStatusChange,
  chipLabel = "Phân loại",
  chipOptions = [],
  selectedChips = [],
  onChipsChange,
  toggleLabel = "Chỉ mục cần chú ý",
  toggleChecked = false,
  onToggleChange,
  advancedFields = [],
  conditions = {},
  onConditionChange,
  onClearConditions,
  onSearchSubmit,
  onCancelFilter,
  onClearAll,
}) {
  const [expanded, setExpanded] = useState(true);
  const [chipMenuOpen, setChipMenuOpen] = useState(false);
  const chipRef = useRef(null);

  useClickOutside(chipRef, () => setChipMenuOpen(false));

  const handleToggleChip = (val) => {
    if (!onChipsChange) return;
    if (selectedChips.includes(val)) {
      onChipsChange(selectedChips.filter((x) => x !== val));
    } else {
      onChipsChange([...selectedChips, val]);
    }
  };

  const leftFields = advancedFields.filter((_, idx) => idx % 2 === 0);
  const rightFields = advancedFields.filter((_, idx) => idx % 2 === 1);

  const renderConditionRow = (field) => {
    const ops = OPERATORS[field.type || "text"] || OPERATORS.text;
    const current = conditions[field.key] || {
      op: getDefaultOperator(field.type),
      value: "",
    };

    return (
      <div key={field.key} className="fp-adv-row">
        <label className="fp-adv-label">{field.label}:</label>

        <select
          className="fp-adv-op"
          value={current.op || getDefaultOperator(field.type)}
          onChange={(e) =>
            onConditionChange?.(field.key, {
              ...current,
              op: e.target.value,
            })
          }
        >
          {ops.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <div className="fp-adv-val-wrap">
          {field.type === "select" ? (
            <select
              className="fp-adv-input"
              value={current.value ?? ""}
              onChange={(e) =>
                onConditionChange?.(field.key, {
                  ...current,
                  value: e.target.value,
                })
              }
            >
              <option value="">Select</option>
              {(field.options || []).map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              type={
                field.type === "number"
                  ? "number"
                  : field.type === "date"
                  ? "date"
                  : "text"
              }
              className="fp-adv-input"
              placeholder={field.placeholder || ""}
              value={current.value ?? ""}
              onChange={(e) =>
                onConditionChange?.(field.key, {
                  ...current,
                  value: e.target.value,
                })
              }
            />
          )}

          {current.value ? (
            <button
              type="button"
              className="fp-adv-clear"
              title="Xóa điều kiện này"
              onClick={() =>
                onConditionChange?.(field.key, {
                  ...current,
                  value: "",
                })
              }
            >
              ×
            </button>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div className="fp">
      {/* Hàng 1: Tìm nhanh + Status + Chips + Toggle */}
      <div className="fp-top">
        <div className="fp-col fp-col--search">
          <span className="fp-caption">{searchLabel}</span>
          <div className="fp-search-group">
            <button
              type="button"
              className="fp-collapse-btn"
              onClick={() => setExpanded((prev) => !prev)}
              title={expanded ? "Thu gọn bộ lọc nâng cao" : "Mở bộ lọc nâng cao"}
            >
              {expanded ? "︿" : "﹀"}
            </button>
            <div className="fp-search-input-wrap">
              <input
                type="text"
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder={searchPlaceholder}
              />
              <span className="fp-search-icon">
                <IconSearch size={13} />
              </span>
            </div>
          </div>
        </div>

        {statusOptions.length > 0 && (
          <div className="fp-col fp-col--status">
            <span className="fp-caption">{statusLabel}</span>
            <select
              className="fp-select"
              value={statusValue}
              onChange={(e) => onStatusChange?.(e.target.value)}
            >
              <option value="">Select</option>
              {statusOptions.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {chipOptions.length > 0 && (
          <div className="fp-col fp-col--chips" ref={chipRef}>
            <span className="fp-caption">{chipLabel}</span>
            <div
              className="fp-chip-box"
              onClick={() => setChipMenuOpen((prev) => !prev)}
            >
              <div className="fp-chip-list">
                {selectedChips.length === 0 ? (
                  <span className="fp-chip-placeholder">Tất cả...</span>
                ) : (
                  selectedChips.map((val) => {
                    const found = chipOptions.find(
                      (c) => String(c.value) === String(val)
                    );
                    return (
                      <span
                        key={val}
                        className="fp-chip"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleChip(val);
                        }}
                      >
                        {found ? found.label : val}
                        <i>×</i>
                      </span>
                    );
                  })
                )}
              </div>
              <span className="fp-chip-dots">⋮</span>
            </div>

            {chipMenuOpen && (
              <div className="fp-chip-dropdown">
                {chipOptions.map((opt) => {
                  const checked = selectedChips.includes(opt.value);
                  return (
                    <label key={opt.value} className="fp-chip-option">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleChip(opt.value)}
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {onToggleChange && (
          <div className="fp-col fp-col--toggle">
            <span className="fp-caption">&nbsp;</span>
            <div className="fp-toggle-wrap">
              <button
                type="button"
                role="switch"
                aria-checked={toggleChecked}
                className={`fp-switch ${toggleChecked ? "is-on" : ""}`}
                onClick={() => onToggleChange(!toggleChecked)}
              >
                <span className="fp-switch__thumb" />
              </button>

              <label className="fp-check-label">
                <input
                  type="checkbox"
                  checked={toggleChecked}
                  onChange={(e) => onToggleChange(e.target.checked)}
                />
                <span>{toggleLabel}</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Hàng 2: Bộ lọc nâng cao 2 cột */}
      {expanded && advancedFields.length > 0 && (
        <div className="fp-adv-grid">
          <div className="fp-adv-col">{leftFields.map(renderConditionRow)}</div>
          <div className="fp-adv-col fp-adv-col--right">
            {rightFields.map(renderConditionRow)}
          </div>
        </div>
      )}

      {/* Hàng 3: SEARCH / CANCEL / CLEAR */}
      <div className="fp-actions">
        <button
          type="button"
          className="fp-btn fp-btn--search"
          onClick={onSearchSubmit}
        >
          SEARCH
        </button>
        <button
          type="button"
          className="fp-btn fp-btn--cancel"
          onClick={() => {
            setExpanded(false);
            onCancelFilter?.();
          }}
        >
          CANCEL
        </button>
        <button
          type="button"
          className="fp-btn fp-btn--clear"
          onClick={() => {
            onClearConditions?.();
            onClearAll?.();
          }}
        >
          CLEAR
        </button>
      </div>
    </div>
  );
}

export default FilterBar;
