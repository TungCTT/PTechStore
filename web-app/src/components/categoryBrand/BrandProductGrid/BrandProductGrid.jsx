import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatVND } from "../categoryBrandData";
import "./BrandProductGrid.css";

export default function BrandProductGrid({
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
    <div className="cb-grid-section">
      <div className="cb-products-grid">
        {visibleProducts.map((item) => (
          <div key={item.id} className="cb-prod-card">
            <div className="cb-prod-badges">
              <span className="cb-badge-red">Giảm {item.discountPercent}%</span>
              <span className="cb-badge-blue">Trả góp 0%</span>
            </div>

            <Link to={`/products/${item.id}`} className="cb-prod-img-wrap">
              {item.badgeOverlay === "AI" && (
                <span className="cb-overlay-ai">✦ AI</span>
              )}
              <img src={item.image} alt={item.name} />
              {(item.isLaptop === undefined || item.isLaptop) && (
                <div className="cb-sw-icons">
                  <span style={{ background: "#1e3a8a" }}>Ps</span>
                  <span style={{ background: "#7c2d12" }}>Ai</span>
                  <span style={{ background: "#dc2626" }}>W</span>
                </div>
              )}
            </Link>

            <div className="cb-spec-mini-tags">
              <span className="cb-cpu-pill">{item.cpuTag}</span>
              <span className="cb-gpu-pill">{item.gpuTag}</span>
            </div>

            <div className="cb-spec-bold-line">{item.specLine}</div>

            <Link to={`/products/${item.id}`} className="cb-prod-title">
              {item.name}
            </Link>

            {item.comingSoon && (
              <span className="cb-coming-soon-badge">Sắp về hàng</span>
            )}

            <div className="cb-prod-price-row">
              <span className="cb-prod-price">{formatVND(item.price)}</span>
              {item.oldPrice && (
                <span className="cb-prod-old">{formatVND(item.oldPrice)}</span>
              )}
            </div>

            {Array.isArray(item.specChips) && item.specChips.length > 0 && (
              <div className="cb-spec-chips-row">
                {item.specChips.map((chip, idx) => (
                  <span key={idx} className="cb-spec-chip">
                    {chip}
                  </span>
                ))}
              </div>
            )}

            {false && (
              <>
                <div className="cb-member-pill cb-member-pill--blue">
                  {item.smemberText}
                </div>
                <div className="cb-member-pill cb-member-pill--purple">
                  {item.studentText}
                </div>
              </>
            )}

            <div className="cb-prod-promo-box">{item.promoNote}</div>

            <div className="cb-prod-bottom">
              <div>
                {!item.comingSoon && (
                  <span className="cb-fast-ship">🚚 2 Giờ</span>
                )}
              </div>
              <button
                type="button"
                className="cb-like-btn"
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
        <div className="cb-load-more-wrap">
          <button
            type="button"
            className="cb-load-more-btn"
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

