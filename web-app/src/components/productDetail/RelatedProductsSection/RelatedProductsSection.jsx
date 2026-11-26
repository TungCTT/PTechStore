import { Link } from "react-router-dom";
import { formatVND } from "../productDetailData";
import "./RelatedProductsSection.css";

export default function RelatedProductsSection({
  relatedProducts = [],
  likedIds = {},
  onToggleLike,
}) {
  if (!relatedProducts || relatedProducts.length === 0) {
    return null;
  }

  return (
    <section className="pdp-related-section">
      <h2 className="pdp-section-heading">Có thể bạn cũng thích</h2>
      <div className="pdp-related-grid">
        {relatedProducts.map((item) => (
          <div key={item.id} className="pdp-rel-card">
            {item.discountPercent > 0 && (
              <div className="pdp-rel-badges">
                <span className="pdp-rel-badge-red">
                  Giảm {item.discountPercent}%
                </span>
              </div>
            )}
            <Link to={`/products/${item.id}`} className="pdp-rel-img-wrap">
              <span className="pdp-rel-brand">{item.brandName}</span>
              <img src={item.image} alt={item.name} />
            </Link>
            <Link to={`/products/${item.id}`} className="pdp-rel-title">
              {item.name}
            </Link>
            {item.specChips?.length > 0 && (
              <div className="pdp-rel-specs">
                {item.specChips.map((chip, idx) => (
                  <span key={idx} className="pdp-rel-spec-chip">
                    {chip}
                  </span>
                ))}
              </div>
            )}
            <div className="pdp-rel-price-row">
              <span className="pdp-rel-price">{formatVND(item.price)}</span>
              {item.oldPrice && item.oldPrice > item.price && (
                <span className="pdp-rel-old">{formatVND(item.oldPrice)}</span>
              )}
            </div>
            <div className="pdp-rel-bottom-row">
              <span
                className={`pdp-rel-stock-pill ${
                  item.inStock ? "is-in-stock" : "is-out-of-stock"
                }`}
              >
                {item.inStock ? "Còn hàng" : "Hết hàng"}
              </span>
              <button
                type="button"
                className="pdp-rel-like-btn"
                onClick={() => onToggleLike?.(item.id)}
                aria-label="Yêu thích"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill={likedIds[item.id] ? "#d70018" : "none"}
                  stroke={likedIds[item.id] ? "#d70018" : "#2563eb"}
                  strokeWidth="2"
                >
                  <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
