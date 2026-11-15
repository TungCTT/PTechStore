import { useState } from "react";
import "./ProductReviewsSection.css";

const REVIEW_FILTERS = [
  "Tất cả",
  "Có hình ảnh",
  "Đã mua hàng",
  "5 sao",
  "4 sao",
  "3 sao",
  "2 sao",
  "1 sao",
];

export default function ProductReviewsSection({ productName, onNotify }) {
  const [activeReviewFilter, setActiveReviewFilter] = useState("Tất cả");

  return (
    <section className="pdp-reviews-section">
      <h2 className="pdp-section-heading">Đánh giá {productName} chính hãng</h2>
      <div className="pdp-reviews-card">
        <div className="pdp-review-filters">
          <span className="pdp-review-filter-label">Lọc đánh giá theo</span>
          {REVIEW_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              className={`pdp-review-chip ${
                activeReviewFilter === filter ? "is-active" : ""
              }`}
              onClick={() => setActiveReviewFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="pdp-reviews-empty">
          <div className="pdp-mascot-circle">🤖</div>
          <p>
            Hiện chưa có đánh giá nào.
            <br />
            Bạn sẽ là người đầu tiên đánh giá sản phẩm này chứ?
          </p>
          <button
            type="button"
            className="pdp-btn-review"
            onClick={() => onNotify?.("Tính năng gửi đánh giá đã sẵn sàng!")}
          >
            Đánh giá ngay
          </button>
        </div>
      </div>
    </section>
  );
}

