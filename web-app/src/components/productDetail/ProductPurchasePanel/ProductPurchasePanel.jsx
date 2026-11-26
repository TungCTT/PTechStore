import { Link } from "react-router-dom";
import { formatVND } from "../productDetailData";
import "./ProductPurchasePanel.css";

export default function ProductPurchasePanel({
  currentPrice,
  originalPrice,
  discountPercent,
  selectedVariant,
  tierInfo,
  attributeGroups = [],
  selectedAttrs = {},
  onSelectAttr,
  getPriceForAttr,
}) {
  const hasDiscount =
    Number(originalPrice) > Number(currentPrice) && Number(discountPercent) > 0;

  const showTierRow =
    !tierInfo?.isAuthenticated ||
    tierInfo?.discountRate > 0 ||
    tierInfo?.maxDiscountRate > 0;

  const stockCount =
    selectedVariant?.stock != null ? Number(selectedVariant.stock) : null;
  const isInStock = stockCount == null ? true : stockCount > 0;

  return (
    <div className="pdp-purchase-panel">
      {/* Price Box */}
      <div className="pdp-price-card">
        <div className="pdp-price-row">
          <div className="pdp-price-main">{formatVND(currentPrice)}</div>
          {hasDiscount && (
            <div className="pdp-price-orig-wrap">
              <span className="pdp-price-original">
                {formatVND(originalPrice)}
              </span>
              <span className="pdp-price-discount-badge">
                -{discountPercent}%
              </span>
            </div>
          )}
        </div>

        {showTierRow && (
          <>
            <div className="pdp-price-divider" />
            <div className="pdp-price-smember">
              {tierInfo?.isAuthenticated ? (
                tierInfo.discountRate > 0 ? (
                  <>
                    <span className="pdp-smember-badge">
                      P-Member ({tierInfo.tierName})
                    </span>
                    <span className="pdp-smember-dot">•</span>
                    <span>
                      Giảm thêm {tierInfo.discountRate}% (
                      <strong className="pdp-smember-highlight">
                        {formatVND(tierInfo.discountAmount)}
                      </strong>
                      )
                    </span>
                    <span className="pdp-smember-dot">•</span>
                    <Link to="/account" className="pdp-smember-check">
                      Xem hạng
                    </Link>
                  </>
                ) : (
                  <>
                    <span className="pdp-smember-badge">
                      P-Member
                      {tierInfo.tierName ? ` (${tierInfo.tierName})` : ""}
                    </span>
                    <span className="pdp-smember-dot">•</span>
                    <span>
                      Ưu đãi hạng thành viên lên đến{" "}
                      <strong className="pdp-smember-highlight">
                        {tierInfo.maxDiscountRate}%
                      </strong>
                    </span>
                    <span className="pdp-smember-dot">•</span>
                    <Link to="/account" className="pdp-smember-check">
                      Xem hạng
                    </Link>
                  </>
                )
              ) : (
                <>
                  <span className="pdp-smember-badge">🎉 P-Member</span>
                  <span className="pdp-smember-dot">•</span>
                  <span>Đăng nhập để xem ưu đãi hạng thành viên</span>
                  <span className="pdp-smember-dot">•</span>
                  <Link to="/login" className="pdp-smember-check">
                    Đăng nhập
                  </Link>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Tình trạng tồn kho & SKU */}
      {selectedVariant && (
        <div className="pdp-variant-meta">
          <span
            className={`pdp-stock-badge ${
              isInStock ? "is-in-stock" : "is-out-of-stock"
            }`}
          >
            {isInStock
              ? `Còn hàng (${stockCount} sản phẩm)`
              : "Hết hàng"}
          </span>
          {selectedVariant.sku && (
            <span className="pdp-sku-text">SKU: {selectedVariant.sku}</span>
          )}
        </div>
      )}

      {/* Render động tất cả nhóm thuộc tính của biến thể */}
      {attributeGroups.map((group) => (
        <div key={group.name} className="pdp-option-group">
          <div className="pdp-option-header">
            <span className="pdp-option-title">{group.name}</span>
          </div>

          {group.isColor ? (
            <div className="pdp-color-grid">
              {group.options.map((opt, idx) => {
                const isActive = selectedAttrs[group.name] === opt.name;
                const displayColorPrice =
                  getPriceForAttr?.(group.name, opt.name) ||
                  opt.price ||
                  currentPrice;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pdp-color-card ${isActive ? "is-active" : ""}`}
                    onClick={() => onSelectAttr?.(group.name, opt.name, idx)}
                  >
                    {isActive && <span className="pdp-corner-check">✓</span>}
                    <img
                      src={opt.thumb}
                      alt={opt.name}
                      className="pdp-color-thumb"
                    />
                    <div className="pdp-color-info">
                      <strong>{opt.name}</strong>
                      <span>{formatVND(displayColorPrice)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="pdp-version-grid">
              {group.options.map((opt) => {
                const isActive = selectedAttrs[group.name] === opt.label;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`pdp-version-card ${isActive ? "is-active" : ""}`}
                    onClick={() => onSelectAttr?.(group.name, opt.label)}
                  >
                    {isActive && <span className="pdp-corner-check">✓</span>}
                    <span className="pdp-version-bottom">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
