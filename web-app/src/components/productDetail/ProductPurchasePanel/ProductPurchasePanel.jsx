import { Link } from "react-router-dom";
import { formatVND } from "../productDetailData";
import "./ProductPurchasePanel.css";

const getVariantEffectivePrice = (variant, fallback = 0) => {
  const rawPrice = Number(variant?.price) || 0;
  const rawDiscounted = Number(variant?.discountedPrice);
  if (rawDiscounted > 0 && rawDiscounted < rawPrice) {
    return rawDiscounted;
  }
  return rawPrice || fallback;
};

const getVariantCardTitle = (idx) => `Tùy chọn ${idx + 1}`;

export default function ProductPurchasePanel({
  currentPrice,
  originalPrice,
  discountPercent,
  selectedVariant,
  variants = [],
  fallbackImage = "",
  onSelectVariant,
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

  const useVariantFirstMode =
    variants.length > 0 && attributeGroups.length > 2;

  const selectedVariantAttrs = (selectedVariant?.attributes || []).filter(
    (a) => String(a?.name || "").trim() && String(a?.value || "").trim()
  );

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

      {/* Khi sản phẩm có > 2 nhóm thuộc tính: chọn theo Phân loại (có ảnh) ở trên, hiện thuộc tính của biến thể đang chọn theo chiều dọc ở dưới */}
      {useVariantFirstMode ? (
        <>
          <div className="pdp-option-group">
            <div className="pdp-option-header">
              <span className="pdp-option-title">Tùy chọn</span>
            </div>
            <div className="pdp-variant-grid">
              {variants.map((variant, idx) => {
                const isActive =
                  String(selectedVariant?.id) === String(variant.id);
                const thumb =
                  variant.imageUrl && !variant.imageUrl.includes("placehold.co")
                    ? variant.imageUrl
                    : fallbackImage;
                const vPrice = getVariantEffectivePrice(variant, currentPrice);
                const title = getVariantCardTitle(idx);
                return (
                  <button
                    key={variant.id || idx}
                    type="button"
                    className={`pdp-color-card ${isActive ? "is-active" : ""}`}
                    onClick={() => onSelectVariant?.(variant)}
                  >
                    {isActive && <span className="pdp-corner-check">✓</span>}
                    {thumb && (
                      <img
                        src={thumb}
                        alt={title}
                        className="pdp-color-thumb"
                      />
                    )}
                    <div className="pdp-color-info">
                      <strong>{title}</strong>
                      <span>{formatVND(vPrice)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedVariantAttrs.length > 0 && (
            <div className="pdp-selected-attrs-grid">
              {selectedVariantAttrs.map((attr, idx) => (
                <div key={`${attr.name}-${idx}`} className="pdp-selected-attr-item">
                  <div className="pdp-option-header">
                    <span className="pdp-option-title">{attr.name}</span>
                  </div>
                  <div className="pdp-version-card is-active pdp-version-card--readonly">
                    <span className="pdp-corner-check">✓</span>
                    <span className="pdp-version-bottom">{attr.value}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Render động tất cả nhóm thuộc tính của biến thể (<= 2 nhóm) */
        attributeGroups.map((group) => (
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
        ))
      )}
    </div>
  );
}
