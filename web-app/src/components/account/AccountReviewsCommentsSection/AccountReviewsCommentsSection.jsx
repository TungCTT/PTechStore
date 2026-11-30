import { useState } from "react";
import { Link } from "react-router-dom";
import "./AccountReviewsCommentsSection.css";

const STATUS_META = {
  PENDING: { label: "Chờ duyệt", className: "acc-rc-status--pending" },
  APPROVED: { label: "Đã duyệt", className: "acc-rc-status--approved" },
  REJECTED: { label: "Bị từ chối", className: "acc-rc-status--rejected" },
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

export default function AccountReviewsCommentsSection({
  reviews = [],
  comments = [],
  loading = false,
  onDeleteReview,
  onDeleteComment,
}) {
  const [subTab, setSubTab] = useState("reviews");
  const [deletingId, setDeletingId] = useState(null);

  const items = subTab === "reviews" ? reviews : comments;

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn chắc chắn muốn xóa mục này?")) return;
    setDeletingId(id);
    try {
      if (subTab === "reviews") {
        await onDeleteReview?.(id);
      } else {
        await onDeleteComment?.(id);
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="acc-section-card">
      <div className="acc-rc-header">
        <div>
          <h2 style={{ margin: 0 }}>Đánh giá & Bình luận của tôi</h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
            Theo dõi trạng thái kiểm duyệt và phản hồi từ Quản Trị Viên PTechStore.
          </p>
        </div>

        <div className="acc-rc-tabs">
          <button
            type="button"
            className={`acc-rc-tab ${subTab === "reviews" ? "is-active" : ""}`}
            onClick={() => setSubTab("reviews")}
          >
            Đánh giá ({reviews.length})
          </button>
          <button
            type="button"
            className={`acc-rc-tab ${subTab === "comments" ? "is-active" : ""}`}
            onClick={() => setSubTab("comments")}
          >
            Bình luận ({comments.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="acc-empty-box">Đang tải dữ liệu...</div>
      ) : items.length === 0 ? (
        <div className="acc-empty-box">
          <p>
            Bạn chưa gửi{" "}
            {subTab === "reviews" ? "đánh giá sản phẩm" : "bình luận / câu hỏi"} nào.
          </p>
          <Link to="/" className="acc-link-cta">
            Khám phá sản phẩm
          </Link>
        </div>
      ) : (
        <div className="acc-rc-list">
          {items.map((item) => {
            const meta = STATUS_META[item.status] || {
              label: item.status,
              className: "",
            };
            return (
              <div key={item.id} className="acc-rc-card">
                <div className="acc-rc-card-top">
                  <Link
                    to={`/products/${item.productId}`}
                    className="acc-rc-product"
                  >
                    {item.productThumbnail && (
                      <img
                        src={item.productThumbnail}
                        alt={item.productName}
                        className="acc-rc-thumb"
                      />
                    )}
                    <div>
                      <div className="acc-rc-product-name">
                        {item.productName || "Sản phẩm"}
                      </div>
                      <span className="acc-rc-date">
                        Gửi lúc {formatDateTimeVN(item.createdAt)}
                      </span>
                    </div>
                  </Link>

                  <div className="acc-rc-right">
                    <span className={`acc-rc-status ${meta.className}`}>
                      {meta.label}
                    </span>
                    <button
                      type="button"
                      className="acc-rc-delete-btn"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item.id)}
                    >
                      {deletingId === item.id ? "Đang xóa..." : "Xóa"}
                    </button>
                  </div>
                </div>

                {subTab === "reviews" && (
                  <div className="acc-rc-stars">{renderStars(item.rating)}</div>
                )}

                {subTab === "comments" && item.parentCommentId && (
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
                    ↳ Phản hồi bình luận
                  </div>
                )}

                <p className="acc-rc-content">{item.content}</p>

                {subTab === "reviews" && item.imageUrl && (
                  <a href={item.imageUrl} target="_blank" rel="noreferrer">
                    <img
                      src={item.imageUrl}
                      alt="Ảnh đánh giá"
                      style={{
                        width: 72,
                        height: 72,
                        objectFit: "cover",
                        borderRadius: 8,
                        border: "1px solid #e2e8f0",
                      }}
                    />
                  </a>
                )}

                {item.adminReply && (
                  <div className="acc-rc-reply">
                    <strong>Phản hồi từ QTV PTechStore:</strong> {item.adminReply}
                  </div>
                )}

                {item.status === "REJECTED" && item.adminNote && (
                  <div className="acc-rc-reject-note">
                    <strong>Lý do từ chối:</strong> {item.adminNote}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
