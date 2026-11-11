import React, { useState, useRef, useMemo, useEffect } from "react";
import useClickOutside from "../../../hooks/useClickOutside";
import { normalizeSearchText } from "../../../utils/slugify";
import { IconPlus } from "../Icons/Icons";
import "./AutocompleteField.css";

/**
 * Searchable Autocomplete / Combobox field.
 * Supports accent-insensitive Vietnamese search, keyboard navigation,
 * and 1-click inline Quick Create when a typed value doesn't exist yet.
 */
function AutocompleteField({
  label,
  placeholder = "Gõ để tìm hoặc chọn...",
  options = [],
  value,
  onChange,
  onQuickCreate,
  quickCreateLabel = "Tạo nhanh",
  required = false,
  error,
  hint,
  disabled = false,
}) {
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  const selectedOption = useMemo(
    () => options.find((opt) => String(opt.value) === String(value)) || null,
    [options, value]
  );

  useEffect(() => {
    if (!isOpen) {
      setQuery(selectedOption ? selectedOption.label : "");
    }
  }, [selectedOption, isOpen]);

  useClickOutside(containerRef, () => {
    setIsOpen(false);
  });

  const filteredOptions = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) return options.slice(0, 30);
    return options
      .filter(
        (opt) =>
          normalizeSearchText(opt.label).includes(q) ||
          normalizeSearchText(opt.subLabel || "").includes(q)
      )
      .slice(0, 30);
  }, [options, query]);

  const exactMatchExists = useMemo(() => {
    const q = normalizeSearchText(query);
    if (!q) return true;
    return options.some((opt) => normalizeSearchText(opt.label) === q);
  }, [options, query]);

  const handleSelect = (opt) => {
    onChange(opt.value, opt);
    setQuery(opt.label);
    setIsOpen(false);
  };

  const handleQuickCreateClick = async () => {
    if (!onQuickCreate || !query.trim() || creating) return;
    try {
      setCreating(true);
      const created = await onQuickCreate(query.trim());
      if (created && created.value !== undefined) {
        onChange(created.value, created);
        setQuery(created.label || query.trim());
      }
      setIsOpen(false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`ptech-autocomplete ${error ? "ptech-autocomplete--error" : ""}`}
    >
      {label && (
        <label className="ptech-autocomplete__label">
          {label}
          {required && <span className="ptech-autocomplete__req">*</span>}
        </label>
      )}

      <div className="ptech-autocomplete__control">
        <input
          type="text"
          value={query}
          disabled={disabled}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true);
            setQuery("");
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          className="ptech-autocomplete__input"
        />
        {selectedOption && !isOpen && (
          <button
            type="button"
            className="ptech-autocomplete__clear"
            title="Xóa lựa chọn"
            onClick={() => {
              onChange("", null);
              setQuery("");
            }}
          >
            ×
          </button>
        )}
      </div>

      {isOpen && !disabled && (
        <div className="ptech-autocomplete__dropdown">
          {filteredOptions.length > 0 ? (
            <ul className="ptech-autocomplete__list">
              {filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <li
                    key={opt.value}
                    className={`ptech-autocomplete__item ${
                      isSelected ? "is-selected" : ""
                    }`}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(opt);
                    }}
                  >
                    <div className="ptech-autocomplete__item-main">
                      <span>{opt.label}</span>
                      {opt.badge && (
                        <span className="ptech-autocomplete__badge">{opt.badge}</span>
                      )}
                    </div>
                    {opt.subLabel && (
                      <span className="ptech-autocomplete__sub">{opt.subLabel}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="ptech-autocomplete__empty">
              Không tìm thấy kết quả phù hợp
            </div>
          )}

          {onQuickCreate && query.trim() && !exactMatchExists && (
            <button
              type="button"
              disabled={creating}
              className="ptech-autocomplete__quick-create"
              onMouseDown={(e) => {
                e.preventDefault();
                handleQuickCreateClick();
              }}
            >
              <IconPlus size={15} />
              <span>
                {creating
                  ? "Đang tạo..."
                  : `${quickCreateLabel} "${query.trim()}"`}
              </span>
            </button>
          )}
        </div>
      )}

      {error ? (
        <p className="ptech-autocomplete__error">{error}</p>
      ) : hint ? (
        <p className="ptech-autocomplete__hint">{hint}</p>
      ) : null}
    </div>
  );
}

export default AutocompleteField;
