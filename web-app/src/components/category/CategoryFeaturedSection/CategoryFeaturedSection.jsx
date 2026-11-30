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
                <span className="cat-badge-blue">Trả góp 0%</span>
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
                <span className="cat-fast-ship">🚚 2 Giờ</span>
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
