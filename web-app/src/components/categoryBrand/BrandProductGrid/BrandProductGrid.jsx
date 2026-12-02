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
              {item.discountPercent > 0 && (
                <span className="cb-badge-red">Giảm {item.discountPercent}%</span>
              )}
              <span className="cb-badge-blue">Chính hãng</span>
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
                  <span className="cb-fast-ship">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <rect x="1" y="3" width="15" height="13" />
                      <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                      <circle cx="5.5" cy="18.5" r="2.5" />
                      <circle cx="18.5" cy="18.5" r="2.5" />
                    </svg>
                    <strong>2 Giờ</strong>
                  </span>
                )}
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

