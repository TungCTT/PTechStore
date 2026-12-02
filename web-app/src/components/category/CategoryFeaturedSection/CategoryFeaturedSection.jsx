import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FEATURED_PRODUCTS, formatVND } from "../categoryData";
import "./CategoryFeaturedSection.css";

const VISIBLE_COUNT = 5;

export default function CategoryFeaturedSection({
  products = FEATURED_PRODUCTS,
  likedIds = {},
  onToggleLike,
}) {
  const [startIndex, setStartIndex] = useState(0);

  const list = Array.isArray(products) && products.length > 0 ? products : FEATURED_PRODUCTS;
  const maxStart = Math.max(0, list.length - VISIBLE_COUNT);

  useEffect(() => {
    setStartIndex(0);
  }, [list.length]);

  const handlePrev = () => {
    setStartIndex((prev) => (prev <= 0 ? maxStart : prev - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) => (prev >= maxStart ? 0 : prev + 1));
  };

  const visibleProducts = list.slice(startIndex, startIndex + VISIBLE_COUNT);

  return (
    <section className="cat-featured-box">
      <div className="cat-featured-header">
        <span className="cat-fire-badge">🔥</span>
        <h2>
          SẢN PHẨM <span>NỔI BẬT</span>
        </h2>
      </div>

      <div className="cat-featured-carousel">
        {list.length > VISIBLE_COUNT && (
          <button
            type="button"
            className="cat-carousel-arrow cat-carousel-arrow--left"
            aria-label="Trước"
            onClick={handlePrev}
          >
            ‹
          </button>
        )}

        <div className="cat-featured-grid">
          {visibleProducts.map((item) => (
            <div key={item.id} className="cat-feat-card">
              <div className="cat-feat-badges">
                {item.discountPercent ? (
                  <span className="cat-badge-red">Giảm {item.discountPercent}%</span>
                ) : (
                  <span />
                )}
                <span className="cat-badge-blue">Chính hãng</span>
              </div>

              <Link to={`/products/${item.id}`} className="cat-feat-img-wrap">
                <img src={item.image} alt={item.name} />
                <div className="cat-feat-Sw-icons">
                  <span style={{ background: "#1e3a8a" }}>Ps</span>
                  <span style={{ background: "#7c2d12" }}>Ai</span>
                  <span style={{ background: "#dc2626" }}>W</span>
                </div>
              </Link>

              <div className="cat-spec-mini-tags">
                <span className="cat-cpu-pill">{item.cpuTag}</span>
                <span className="cat-gpu-pill">{item.gpuTag}</span>
              </div>

              <div className="cat-spec-bold-line">{item.specLine}</div>

              <Link to={`/products/${item.id}`} className="cat-feat-title">
                {item.name}
              </Link>

              <div className="cat-feat-price-row">
                <span className="cat-feat-price">{formatVND(item.price)}</span>
                {item.oldPrice && (
                  <span className="cat-feat-old">{formatVND(item.oldPrice)}</span>
                )}
              </div>

              <div className="cat-feat-bottom">
                <span className="cat-fast-ship">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="1" y="3" width="15" height="13" />
                    <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                    <circle cx="5.5" cy="18.5" r="2.5" />
                    <circle cx="18.5" cy="18.5" r="2.5" />
                  </svg>
                  <strong>2 Giờ</strong>
                </span>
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

        {list.length > VISIBLE_COUNT && (
          <button
            type="button"
            className="cat-carousel-arrow cat-carousel-arrow--right"
            aria-label="Tiếp"
            onClick={handleNext}
          >
            ›
          </button>
        )}
      </div>
    </section>
  );
}
