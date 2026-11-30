import "./ProductGallery.css";

export default function ProductGallery({
  name,
  subtitle,
  images = [],
  activeImageIdx,
  onSelectImage,
  isLiked,
  onToggleLike,
}) {
  return (
    <div className="pdp-gallery">
      <h1 className="pdp-title">{name}</h1>
      {subtitle && <p className="pdp-subtitle">{subtitle}</p>}

      <div className="pdp-quick-links">
        <a
          href="#pdp-reviews"
          className="pdp-quick-link"
          onClick={(e) => {
            const el = document.getElementById("pdp-reviews");
            if (el) {
              e.preventDefault();
              el.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#2563eb"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
          <span>Đánh giá</span>
        </a>
        <span className="pdp-quick-sep">|</span>
        <a
          href="#pdp-qa"
          className="pdp-quick-link"
          onClick={(e) => {
            const el = document.getElementById("pdp-qa");
            if (el) {
              e.preventDefault();
              el.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#2563eb"
            strokeWidth="2"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span>Hỏi đáp</span>
        </a>
        <span className="pdp-quick-sep">|</span>
        <a
          href="#pdp-specs"
          className="pdp-quick-link"
          onClick={(e) => {
            const el = document.getElementById("pdp-specs");
            if (el) {
              e.preventDefault();
              el.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#2563eb"
            strokeWidth="2"
          >
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <rect x="9" y="9" width="6" height="6" />
            <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
          </svg>
          <span>Thông số</span>
        </a>
        <span className="pdp-quick-sep">|</span>
        <a
          href="#pdp-warranty"
          className="pdp-quick-link"
          onClick={(e) => {
            const el = document.getElementById("pdp-warranty");
            if (el) {
              e.preventDefault();
              el.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#2563eb"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <span>Bảo hành</span>
        </a>
      </div>

      <div className="pdp-gallery-stage">
        <button
          type="button"
          className="pdp-gallery-nav pdp-gallery-nav--prev"
          aria-label="Ảnh trước"
          onClick={() =>
            onSelectImage(activeImageIdx === 0 ? images.length - 1 : activeImageIdx - 1)
          }
        >
          ‹
        </button>
        <img
          src={images[activeImageIdx]}
          alt={name}
          className="pdp-gallery-main-img"
        />
        <button
          type="button"
          className="pdp-gallery-nav pdp-gallery-nav--next"
          aria-label="Ảnh tiếp"
          onClick={() =>
            onSelectImage(activeImageIdx === images.length - 1 ? 0 : activeImageIdx + 1)
          }
        >
          ›
        </button>
      </div>

      <div className="pdp-thumbs">
        <button type="button" className="pdp-thumb pdp-thumb--feature">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" />
          </svg>
          <span>Video</span>
        </button>
        {images.map((imgUrl, idx) => (
          <button
            key={idx}
            type="button"
            className={`pdp-thumb ${activeImageIdx === idx ? "is-active" : ""}`}
            onClick={() => onSelectImage(idx)}
          >
            <img src={imgUrl} alt={`Thumbnail ${idx + 1}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
