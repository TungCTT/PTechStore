import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatVND } from "../categoryData";
import "./CategoryProductGrid.css";

export default function CategoryProductGrid({
  products = [],
  likedIds = {},
  onToggleLike,
  pageSize = 15,
}) {
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const firstId = products[0]?.id || "";
  useEffect(() => {
    setVisibleCount(pageSize);
  }, [firstId, products.length, pageSize]);

  const visibleProducts = products.slice(0, visibleCount);
  const remaining = Math.max(0, products.length - visibleProducts.length);

  return (
    <div className="cat-grid-section">
      <div className="cat-products-grid">
        {visibleProducts.map((item) => (
          <div key={item.id} className="cat-prod-card">
            <div className="cat-prod-badges">
              <span className="cat-badge-red">Giảm {item.discountPercent}%</span>
              <span className="cat-badge-blue">Trả góp 0%</span>
            </div>

            <Link to={`/products/${item.id}`} className="cat-prod-img-wrap">
              {item.badgeOverlay === "AI" && (
                <span className="cat-overlay-ai">✦ AI</span>
              )}
              {item.badgeOverlay === "Office" && (
                <span className="cat-overlay-office">⊞ Office</span>
              )}
              <img src={item.image} alt={item.name} />
              {(item.isLaptop === undefined || item.isLaptop) && (
                <div className="cat-feat-Sw-icons">
                  <span style={{ background: "#1e3a8a" }}>Ps</span>
                  <span style={{ background: "#7c2d12" }}>Ai</span>
                  <span style={{ background: "#dc2626" }}>W</span>
                </div>
              )}
            </Link>

            <div className="cat-spec-mini-tags">
              <span className="cat-cpu-pill">{item.cpuTag}</span>
              <span className="cat-gpu-pill">{item.gpuTag}</span>
            </div>

            <div className="cat-spec-bold-line">{item.specLine}</div>

            <Link to={`/products/${item.id}`} className="cat-prod-title">
              {item.name}
            </Link>

            <div className="cat-prod-price-row">
              <span className="cat-prod-price">{formatVND(item.price)}</span>
              {item.oldPrice && (
                <span className="cat-prod-old">{formatVND(item.oldPrice)}</span>
              )}
            </div>

            {false && (
              <>
                <div className="cat-member-pill cat-member-pill--blue">
                  {item.smemberText}
                </div>
                <div className="cat-member-pill cat-member-pill--purple">
                  {item.studentText}
                </div>
              </>
            )}

            <div className="cat-prod-promo-box">{item.promoNote}</div>

            <div className="cat-prod-bottom">
              <div className="cat-prod-bottom-left">
                <span className="cat-fast-ship">🚚 2 Giờ</span>
                {item.rating && (
                  <span className="cat-prod-rating">⭐ {item.rating}</span>
                )}
              </div>
              <button
                type="button"
                className="cat-like-btn"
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

      {remaining > 0 && (
        <div className="cat-load-more-wrap">
          <button
            type="button"
            className="cat-load-more-btn"
            onClick={() => setVisibleCount((prev) => prev + pageSize)}
          >
            <span>Xem thêm {remaining} sản phẩm</span>
            <span>∨</span>
          </button>
        </div>
      )}
    </div>
  );
}

