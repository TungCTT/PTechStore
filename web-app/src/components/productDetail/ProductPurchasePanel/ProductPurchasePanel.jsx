import { formatVND } from "../productDetailData";
import "./ProductPurchasePanel.css";

export default function ProductPurchasePanel({
  currentPrice,
  smemberDiscount,
  versions = [],
  selectedVersion,
  onSelectVersion,
  colors = [],
  selectedColor,
  onSelectColor,
  getPriceForColor,
}) {
  return (
    <div className="pdp-purchase-panel">
      {/* Price Box */}
      <div className="pdp-price-card">
        <div className="pdp-price-main">{formatVND(currentPrice)}</div>
        <div className="pdp-price-divider" />
        <div className="pdp-price-smember">
          <span className="pdp-smember-badge">🎉 P-Member</span>
          <span className="pdp-smember-dot">•</span>
          <span>
            Giảm thêm đến{" "}
            <strong className="pdp-smember-highlight">
              {formatVND(smemberDiscount)}
            </strong>
          </span>
          <span className="pdp-smember-dot">•</span>
          <a href="#check-smember" className="pdp-smember-check">
            Kiểm tra
          </a>
        </div>
      </div>

      {/* Phiên bản (chỉ hiển thị nếu sản phẩm có attribute "Phiên bản") */}
      {versions.length > 0 && (
        <div className="pdp-option-group">
          <div className="pdp-option-header">
            <span className="pdp-option-title">Phiên bản</span>
          </div>
          <div className="pdp-version-grid">
            {versions.map((ver) => {
              const isActive = selectedVersion === ver.label;
              return (
                <button
                  key={ver.id}
                  type="button"
                  className={`pdp-version-card ${isActive ? "is-active" : ""}`}
                  onClick={() => onSelectVersion?.(ver.label)}
                >
                  {isActive && <span className="pdp-corner-check">✓</span>}
                  <span className="pdp-version-bottom">{ver.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Màu sắc (chỉ hiển thị nếu sản phẩm có attribute "Màu sắc") */}
      {colors.length > 0 && (
        <div className="pdp-option-group">
          <div className="pdp-option-header">
            <span className="pdp-option-title">Màu sắc</span>
          </div>
          <div className="pdp-color-grid">
            {colors.map((color, idx) => {
              const isActive = selectedColor === color.name;
              const displayColorPrice =
                getPriceForColor?.(color.name) || color.price || currentPrice;
              return (
                <button
                  key={color.id}
                  type="button"
                  className={`pdp-color-card ${isActive ? "is-active" : ""}`}
                  onClick={() => onSelectColor?.(color.name, idx)}
                >
                  {isActive && <span className="pdp-corner-check">✓</span>}
                  <img
                    src={color.thumb}
                    alt={color.name}
                    className="pdp-color-thumb"
                  />
                  <div className="pdp-color-info">
                    <strong>{color.name}</strong>
                    <span>{formatVND(displayColorPrice)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
