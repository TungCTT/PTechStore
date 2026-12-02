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
              {item.discountPercent > 0 && (
                <span className="cat-badge-red">Giảm {item.discountPercent}%</span>
              )}
              <span className="cat-badge-blue">Chính hãng</span>
            </div>

            <Link to={`/products/${item.id}`} className="cat-prod-img-wrap">
              {item.badgeOverlay === "AI" && (
                <span className="cat-overlay-ai">✦ AI</span>
              )}
              {item.badgeOverlay === "Office" && (
                <span className="cat-overlay-office">⊞ Office</span>
              )}
              <img src={item.image} alt={item.name} />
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
                <span className="cat-fast-ship">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="1" y="3" width="15" height="13" />
                    <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                    <circle cx="5.5" cy="18.5" r="2.5" />
                    <circle cx="18.5" cy="18.5" r="2.5" />
                  </svg>
                  <strong>2 Giờ</strong>
                </span>
                <span
                  className="cat-prod-rating"
                  style={{
                    color: Number(item.reviewCount) > 0 ? "#111827" : "#94a3b8",
                  }}
                >
                  <span
                    style={{
                      color: Number(item.reviewCount) > 0 ? "#f59e0b" : "#94a3b8",
                      marginRight: 3,
                    }}
                  >
                    {Number(item.reviewCount) > 0 ? "★" : "☆"}
                  </span>
                  {Number(item.reviewCount) > 0
                    ? `${Number(item.rating).toFixed(1).replace(/\.0$/, "")} (${item.reviewCount})`
                    : "0"}
                </span>
              </div>
              <Link
                to={`/products/${item.id}`}
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#2563eb",
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                Xem chi tiết ›
              </Link>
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

