import { Link } from "react-router-dom";
import { formatVND } from "../productDetailData";
import "./RelatedProductsSection.css";

export default function RelatedProductsSection({
  relatedProducts = [],
  likedIds = {},
  onToggleLike,
}) {
  return (
    <section className="pdp-related-section">
      <h2 className="pdp-section-heading">Có thể bạn cũng thích</h2>
      <div className="pdp-related-grid">
        {relatedProducts.map((item) => (
          <div key={item.id} className="pdp-rel-card">
            <div className="pdp-rel-badges">
              <span className="pdp-rel-badge-red">Giảm {item.discountPercent}%</span>
              <span className="pdp-rel-badge-blue">Trả góp 0%</span>
            </div>
            <Link to={`/products/${item.id}`} className="pdp-rel-img-wrap">
              <span className="pdp-rel-brand">{item.brandName}</span>
              <img src={item.image} alt={item.name} />
            </Link>
            <Link to={`/products/${item.id}`} className="pdp-rel-title">
              {item.name}
            </Link>
            <div className="pdp-rel-price-row">
              <span className="pdp-rel-price">{formatVND(item.price)}</span>
              <span className="pdp-rel-old">{formatVND(item.oldPrice)}</span>
            </div>
            <div className="pdp-rel-promo-pill">{item.promoNote}</div>
            <div className="pdp-rel-bottom-row">
              <span className="pdp-rel-fast-badge">🚚 2 Giờ</span>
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

