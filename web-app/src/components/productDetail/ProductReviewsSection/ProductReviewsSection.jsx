import { useCallback, useEffect, useMemo, useState } from "react";
import { uploadSingleFile } from "../../../services/fileService";
import {
  checkReviewEligibility,
  createProductReview,
  getProductReviews,
} from "../../../services/reviewCommentService";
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

const STAR_LABELS = {
  1: "Rất tệ",
  2: "Tệ",
  3: "Bình thường",
  4: "Tốt",
  5: "Tuyệt vời",
};

function formatDateTimeVN(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderStars(count) {
  const n = Math.max(0, Math.min(5, Number(count) || 0));
  return "★".repeat(n) + "☆".repeat(5 - n);
}

export default function ProductReviewsSection({
  productId,
  productName,
  isAuthenticated,
  onRequireAuth,
  onNotifySuccess,
  onNotifyError,
}) {
  const [summary, setSummary] = useState({
    averageRating: 0,
    totalReviews: 0,
    ratingCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    reviews: [],
  });
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("Tất cả");

  const [showForm, setShowForm] = useState(false);
  const [eligibility, setEligibility] = useState({
    checked: false,
    eligible: false,
    orderItemId: null,
    reason: "",
  });
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const data = await getProductReviews(productId);
      setSummary({
        averageRating: Number(data?.averageRating) || 0,
        totalReviews: Number(data?.totalReviews) || 0,
        ratingCounts: data?.ratingCounts || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        reviews: Array.isArray(data?.reviews) ? data.reviews : [],
      });
    } catch {
      setSummary({
        averageRating: 0,
        totalReviews: 0,
        ratingCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        reviews: [],
      });
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadReviews();
    setShowForm(false);
    setActiveFilter("Tất cả");
  }, [loadReviews]);

  useEffect(() => {
    if (!isAuthenticated || !productId) {
      setEligibility({ checked: false, eligible: false, orderItemId: null, reason: "" });
      return undefined;
    }
    let active = true;
    checkReviewEligibility(productId)
      .then((res) => {
        if (!active) return;
        setEligibility({
          checked: true,
          eligible: Boolean(res?.eligible),
          orderItemId: res?.orderItemId || null,
          reason:
            res?.reason ||
            "Chỉ khách hàng đã mua và nhận hàng thành công sản phẩm này mới có thể đánh giá.",
        });
      })
      .catch(() => {
        if (!active) return;
        setEligibility({
          checked: true,
          eligible: false,
          orderItemId: null,
          reason:
            "Chỉ khách hàng đã mua và nhận hàng thành công sản phẩm này mới có thể đánh giá.",
        });
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, productId]);

  const filteredReviews = useMemo(() => {
    const list = summary.reviews || [];
    if (activeFilter === "Tất cả") return list;
    if (activeFilter === "Có hình ảnh") {
      return list.filter((r) => Boolean(r.imageUrl));
    }
    if (activeFilter === "Đã mua hàng") {
      return list.filter((r) => Boolean(r.verifiedPurchase || r.orderItemId));
    }
    const starMatch = activeFilter.match(/^(\d)\s*sao$/);
    if (starMatch) {
      const star = Number(starMatch[1]);
      return list.filter((r) => Number(r.rating) === star);
    }
    return list;
  }, [summary.reviews, activeFilter]);

  const handleOpenForm = () => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    if (eligibility.checked && !eligibility.eligible) {
      onNotifyError?.(
        eligibility.reason ||
          "Bạn cần mua và nhận hàng thành công sản phẩm này trước khi gửi đánh giá."
      );
      return;
    }
    setShowForm(true);
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const uploaded = await uploadSingleFile(file, `review-${productId}`);
      if (uploaded?.fileUrl) {
        setImageUrl(uploaded.fileUrl);
        onNotifySuccess?.("Đã tải ảnh đính kèm thành công!");
      }
    } catch (err) {
      onNotifyError?.(err?.message || "Không thể tải ảnh lên lúc này.");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    const trimmed = content.trim();
    if (!trimmed) {
      onNotifyError?.("Vui lòng nhập nội dung đánh giá!");
      return;
    }

    setSubmitting(true);
    try {
      await createProductReview({
        productId,
        orderItemId: eligibility.orderItemId,
        rating,
        content: trimmed,
        imageUrl: imageUrl || null,
      });
      setContent("");
      setRating(5);
      setImageUrl("");
      setShowForm(false);
      onNotifySuccess?.(
        "Đã gửi đánh giá! Đánh giá của bạn đang chờ quản trị viên duyệt trước khi hiển thị."
      );
    } catch (err) {
      onNotifyError?.(err?.message || "Không thể gửi đánh giá lúc này.");
    } finally {
      setSubmitting(false);
    }
  };

  const displayStar = hoverRating || rating;

  return (
    <section className="pdp-reviews-section" id="pdp-reviews">
      <h2 className="pdp-section-heading">
        Đánh giá {productName || "sản phẩm"} chính hãng
      </h2>
      <div className="pdp-reviews-card">
        {/* Rating Summary */}
        <div className="pdp-reviews-summary">
          <div className="pdp-reviews-score-box">
            <div className="pdp-reviews-score-num">
              {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : "0.0"}
              <span>/5</span>
            </div>
            <div className="pdp-reviews-stars">
              {renderStars(Math.round(summary.averageRating))}
            </div>
            <div className="pdp-reviews-count">
              {summary.totalReviews} đánh giá đã duyệt
            </div>
          </div>

          <div className="pdp-reviews-bars">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = Number(summary.ratingCounts?.[star]) || 0;
              const pct =
                summary.totalReviews > 0
                  ? Math.round((count / summary.totalReviews) * 100)
                  : 0;
              return (
                <div key={star} className="pdp-rating-bar-row">
                  <span className="pdp-rating-bar-star">{star} ★</span>
                  <div className="pdp-rating-bar-track">
                    <div
                      className="pdp-rating-bar-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="pdp-rating-bar-count">{count}</span>
                </div>
              );
            })}
          </div>

          <div className="pdp-reviews-cta-col">
            <button
              type="button"
              className="pdp-btn-review"
              onClick={handleOpenForm}
            >
              Viết đánh giá ngay
            </button>
            <small>
              {isAuthenticated && eligibility.checked && !eligibility.eligible
                ? "Chỉ áp dụng cho khách đã mua & nhận sản phẩm"
                : "Yêu cầu đã mua hàng · Hiển thị sau khi QTV duyệt"}
            </small>
          </div>
        </div>

        {/* Review Form */}
        {showForm && (
          <form className="pdp-review-form" onSubmit={handleSubmit}>
            <div className="pdp-review-form-head">
              <h4>Đánh giá của bạn về {productName}</h4>
            </div>

            <div className="pdp-star-picker">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`pdp-star-btn ${star <= displayStar ? "is-filled" : ""}`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  aria-label={`Chọn ${star} sao`}
                >
                  ★
                </button>
              ))}
              <span className="pdp-star-label">
                {displayStar}/5 — {STAR_LABELS[displayStar]}
              </span>
            </div>

            <textarea
              className="pdp-review-textarea"
              placeholder="Chia sẻ trải nghiệm thực tế của bạn về sản phẩm (chất lượng, hiệu năng, đóng gói...)"
              maxLength={1500}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />

            <div className="pdp-review-upload-row">
              <label className="pdp-review-upload-btn">
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  disabled={uploadingImage}
                  onChange={handleUploadImage}
                />
                📷 {uploadingImage ? "Đang tải ảnh..." : "Thêm hình ảnh (tùy chọn)"}
              </label>

              {imageUrl && (
                <div className="pdp-review-upload-preview">
                  <img src={imageUrl} alt="Ảnh đính kèm đánh giá" />
                  <button
                    type="button"
                    onClick={() => setImageUrl("")}
                    aria-label="Xóa ảnh đính kèm"
                  >
                    ×
                  </button>
                </div>
              )}
            </div>

            <div className="pdp-review-form-foot">
              <span className="pdp-review-moderation-hint">
                Bạn có thể theo dõi trạng thái duyệt trong mục Tài khoản → Đánh giá & Bình luận.
              </span>
              <div className="pdp-review-form-btns">
                <button
                  type="button"
                  className="pdp-btn-cancel"
                  onClick={() => setShowForm(false)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="pdp-btn-review"
                  disabled={submitting || uploadingImage}
                >
                  {submitting ? "Đang gửi..." : "Gửi đánh giá"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Filter Chips */}
        <div className="pdp-review-filters">
          <span className="pdp-review-filter-label">Lọc đánh giá theo</span>
          {REVIEW_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              className={`pdp-review-chip ${
                activeFilter === filter ? "is-active" : ""
              }`}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Review List */}
        {loading ? (
          <div className="pdp-reviews-empty">
            <p>Đang tải đánh giá...</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="pdp-reviews-empty">
            <div className="pdp-mascot-circle">⭐</div>
            <p>
              {summary.totalReviews === 0
                ? "Hiện chưa có đánh giá nào được duyệt. Bạn sẽ là người đầu tiên đánh giá sản phẩm này chứ?"
                : "Không có đánh giá nào khớp bộ lọc đang chọn."}
            </p>
            {summary.totalReviews === 0 && !showForm && (
              <button
                type="button"
                className="pdp-btn-review"
                onClick={handleOpenForm}
              >
                Đánh giá ngay
              </button>
            )}
          </div>
        ) : (
          <div className="pdp-reviews-list">
            {filteredReviews.map((item) => {
              const initial = (item.userFullName || "K").trim().charAt(0).toUpperCase();
              return (
                <article key={item.id} className="pdp-review-item">
                  <div className="pdp-review-item-head">
                    <div className="pdp-review-author">
                      <span className="pdp-review-avatar">
                        {item.userAvatarUrl ? (
                          <img src={item.userAvatarUrl} alt={item.userFullName} />
                        ) : (
                          initial
                        )}
                      </span>
                      <strong>{item.userFullName || "Khách hàng"}</strong>
                      {(item.verifiedPurchase || item.orderItemId) && (
                        <span className="pdp-review-verified">✓ Đã mua hàng</span>
                      )}
                    </div>
                    <span className="pdp-review-date">
                      {formatDateTimeVN(item.createdAt)}
                    </span>
                  </div>

                  <div className="pdp-review-item-stars">
                    {renderStars(item.rating)}
                  </div>

                  <p className="pdp-review-item-content">{item.content}</p>

                  {item.imageUrl && (
                    <a
                      href={item.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="pdp-review-photo-link"
                    >
                      <img
                        src={item.imageUrl}
                        alt="Ảnh đánh giá sản phẩm"
                        className="pdp-review-photo"
                      />
                    </a>
                  )}

                  {item.adminReply && (
                    <div className="pdp-review-admin-reply">
                      <div className="pdp-review-admin-reply-head">
                        <span>Quản Trị Viên PTechStore</span>
                        <span className="pdp-qtv-badge">QTV</span>
                      </div>
                      <div>{item.adminReply}</div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
