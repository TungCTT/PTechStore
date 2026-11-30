import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FEATURED_PRODUCTS,
  formatVND,
  mapApiProductToCard,
} from "../../category/categoryData";
import {
  getAllProducts,
  getRecentlyViewedProductIds,
  getRecommendedProducts,
} from "../../../services/productService";
import "./HomeSuggestedSection.css";

const EXCLUDED_SLUGS = new Set(["dien-thoai", "may-tinh-bang"]);

export default function HomeSuggestedSection() {
  const [suggestedProducts, setSuggestedProducts] = useState([]);
  const [likedIds, setLikedIds] = useState({});

  useEffect(() => {
    let active = true;
    const loadSuggested = async () => {
      try {
        const recentIds = getRecentlyViewedProductIds();
        const recommended = await getRecommendedProducts(recentIds, 5);
        if (active && Array.isArray(recommended) && recommended.length > 0) {
          setSuggestedProducts(
            recommended.slice(0, 5).map((p, idx) => mapApiProductToCard(p, idx))
          );
          return;
        }
      } catch {
        // Fallback xuống getAllProducts bên dưới nếu API recommended gặp lỗi
      }

      try {
        const all = await getAllProducts();
        const filtered = Array.isArray(all)
          ? all.filter(
              (p) => !EXCLUDED_SLUGS.has((p.category?.slug || "").toLowerCase())
            )
          : [];
        if (active && filtered.length > 0) {
          const firstFive = filtered
            .slice(0, 5)
            .map((p, idx) => mapApiProductToCard(p, idx));
          setSuggestedProducts(firstFive);
        } else if (active) {
          setSuggestedProducts(FEATURED_PRODUCTS.slice(0, 5));
        }
      } catch {
        if (active) {
          setSuggestedProducts(FEATURED_PRODUCTS.slice(0, 5));
        }
      }
    };
    loadSuggested();
    return () => {
      active = false;
    };
  }, []);

  const displayList =
    suggestedProducts.length > 0
      ? suggestedProducts
      : FEATURED_PRODUCTS.slice(0, 5);

  const toggleLike = (id) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section className="home-below-hero container">
      {/* ---------- 1. BANNER NGANG: BACK TO SCHOOL - PTECH CAMPUS ---------- */}
      <Link to="/category/laptop" className="home-student-banner">
        <div className="home-student-banner__left">
          <span className="home-student-bag" aria-hidden="true">
            <svg viewBox="0 0 36 40" width="30" height="34">
              <path
                d="M11 12V9a7 7 0 0 1 14 0v3"
                fill="none"
                stroke="#1e293b"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <polygon
                points="4,12 32,12 34,38 2,38"
                rx="4"
                fill="#d70018"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text
                x="18"
                y="30"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="16"
                fontWeight="900"
              >
                P
              </text>
            </svg>
          </span>
          <span className="home-student-sayhi" style={{ fontSize: "22px" }}>
            BACK TO SCHOOL
          </span>
          <strong className="home-student-headline" style={{ fontSize: "23px" }}>
            P-STUDENT • PTECH CAMPUS
          </strong>
        </div>

        <div className="home-student-banner__center" aria-hidden="true">
          <div className="home-student-avatar home-student-avatar--boy">
            <span>👨‍🎓</span>
            <em>💻</em>
          </div>
          <div className="home-student-avatar home-student-avatar--girl">
            <span>👩‍🏫</span>
            <em>🎧</em>
          </div>
        </div>

        <div className="home-student-banner__right">
          <div className="home-student-subsidy">
            <div className="home-student-subsidy-text">
              <span>Ưu đãi</span>
              <span>Laptop &amp; PC đến</span>
            </div>
            <strong>3</strong>
            <em>Triệu</em>
          </div>

          <span className="home-student-detail-btn">XEM CHI TIẾT</span>
        </div>
      </Link>

      {/* ---------- 2. KHUNG GỢI Ý CHO BẠN (5 SẢN PHẨM ĐẦU TIÊN) ---------- */}
      <div className="home-suggest-box">
        {/* Top Ribbon */}
        <div className="home-suggest-ribbon-wrap">
          <div className="home-suggest-ribbon">
            <span className="home-suggest-sparkle" aria-hidden="true">
              ✦
            </span>
            <h2>GỢI Ý CHO BẠN</h2>
          </div>
        </div>

        {/* 5 Product Cards Grid */}
        <div className="home-suggest-grid-wrap">
          <div className="home-suggest-grid">
            {displayList.map((item) => {
              const isLiked = Boolean(likedIds[item.id]);
              return (
                <article key={item.id} className="home-suggest-card">
                  {/* Top Badges */}
                  <div className="home-suggest-card__badges">
                    <span className="home-suggest-badge-discount">
                      Giảm {item.discountPercent || 10}%
                    </span>
                    <span className="home-suggest-badge-installment">
                      Trả góp 0%
                    </span>
                  </div>

                  {/* Product Image */}
                  <Link
                    to={`/products/${item.id}`}
                    className="home-suggest-card__thumb"
                  >
                    <img src={item.image} alt={item.name} loading="lazy" />
                  </Link>

                  {/* Spec Chips */}
                  <div className="home-suggest-card__specs">
                    <div className="home-suggest-spec-pills">
                      <span>{item.cpuTag || "Chính hãng"}</span>
                      <span>{item.gpuTag || "Mới 100%"}</span>
                    </div>
                    <div className="home-suggest-spec-bold">
                      {item.specLine || "Bảo hành chính hãng"}
                    </div>
                  </div>

                  {/* Product Title */}
                  <h3 className="home-suggest-card__title">
                    <Link to={`/products/${item.id}`}>{item.name}</Link>
                  </h3>

                  {/* Price Row */}
                  <div className="home-suggest-card__prices">
                    <strong className="home-suggest-price-now">
                      {formatVND(item.price)}
                    </strong>
                    {item.oldPrice > item.price && (
                      <span className="home-suggest-price-old">
                        {formatVND(item.oldPrice)}
                      </span>
                    )}
                  </div>

                  {/* Student Discount Tag (Tạm ẩn) */}
                  {false && (
                    <div className="home-suggest-student-tag">
                      P-Student giảm thêm{" "}
                      {formatVND(item.studentDiscount || 500000)}
                    </div>
                  )}

                  {/* Bottom Delivery & Heart Row */}
                  <div className="home-suggest-card__foot">
                    <span className="home-suggest-fast-pill">
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                      >
                        <rect x="1" y="3" width="15" height="13" />
                        <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                        <circle cx="5.5" cy="18.5" r="2.5" />
                        <circle cx="18.5" cy="18.5" r="2.5" />
                      </svg>
                      <strong>2 Giờ</strong>
                    </span>

                    <button
                      type="button"
                      className={`home-suggest-like-btn ${
                        isLiked ? "is-liked" : ""
                      }`}
                      onClick={() => toggleLike(item.id)}
                      aria-label="Yêu thích"
                    >
                      <svg
                        width="19"
                        height="19"
                        viewBox="0 0 24 24"
                        fill={isLiked ? "#d70018" : "none"}
                        stroke={isLiked ? "#d70018" : "#2563eb"}
                        strokeWidth="2"
                      >
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                      </svg>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
