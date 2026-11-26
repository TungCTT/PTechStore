import { formatVND } from "../productDetailData";
import "./ProductStickyBar.css";

export default function ProductStickyBar({
  visible = false,
  name,
  image,
  variantLabel,
  currentPrice,
  originalPrice,
  isOutOfStock = false,
  onBuyNow,
  onAddToCart,
}) {
  if (!visible || !name) {
    return null;
  }

  const hasDiscount = Number(originalPrice) > Number(currentPrice);

  return (
    <div className="pdp-sticky-bar" role="region" aria-label="Mua nhanh sản phẩm">
      <div className="container pdp-sticky-inner">
        <div className="pdp-sticky-product">
          {image && (
            <img src={image} alt={name} className="pdp-sticky-thumb" />
          )}
          <div className="pdp-sticky-info">
            <strong className="pdp-sticky-name">{name}</strong>
            {variantLabel && (
              <span className="pdp-sticky-variant">{variantLabel}</span>
            )}
          </div>
        </div>

        <div className="pdp-sticky-actions">
          <div className="pdp-sticky-price-box">
            <strong className="pdp-sticky-price">
              {formatVND(currentPrice)}
            </strong>
            {hasDiscount && (
              <span className="pdp-sticky-old-price">
                {formatVND(originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            className="pdp-sticky-buy-btn"
            disabled={isOutOfStock}
            onClick={onBuyNow}
          >
            {isOutOfStock ? "HẾT HÀNG" : "MUA NGAY"}
          </button>

          <button
            type="button"
            className="pdp-sticky-cart-btn"
            disabled={isOutOfStock}
            onClick={onAddToCart}
            aria-label="Thêm vào giỏ hàng"
            title="Thêm vào giỏ hàng"
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              <line x1="12" y1="9" x2="12" y2="15" />
              <line x1="9" y1="12" x2="15" y2="12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
