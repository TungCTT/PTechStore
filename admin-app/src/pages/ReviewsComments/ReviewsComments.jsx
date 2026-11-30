import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import useNotification from "../../hooks/useNotification";
import {
  deleteComment,
  deleteReview,
  getAllComments,
  getAllReviews,
  moderateComment,
  moderateReview,
} from "../../services/moderationService";
import { formatDateTime } from "../../utils/formatters";
import "./ReviewsComments.css";

const STATUS_OPTIONS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ duyệt" },
  { key: "APPROVED", label: "Đã duyệt" },
  { key: "REJECTED", label: "Từ chối" },
];

const STATUS_META = {
  PENDING: { label: "Chờ duyệt", className: "rc-status-badge--pending" },
  APPROVED: { label: "Đã duyệt", className: "rc-status-badge--approved" },
  REJECTED: { label: "Từ chối", className: "rc-status-badge--rejected" },
};

function renderStars(rating) {
  const count = Math.max(0, Math.min(5, Number(rating) || 0));
  return "★".repeat(count) + "☆".repeat(5 - count);
}

function ReviewsComments() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isFormTabActive, openFormTab, closeFormTab } = useOutletContext();
  const { showSuccess, showError } = useNotification();

  const activeSection =
    searchParams.get("section") === "comments" ? "comments" : "reviews";

  const [reviews, setReviews] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [selectedItem, setSelectedItem] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [noteDraft, setNoteDraft] = useState("");

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [revList, comList] = await Promise.all([
        getAllReviews(),
        getAllComments(),
      ]);
      setReviews(Array.isArray(revList) ? revList : []);
      setComments(Array.isArray(comList) ? comList : []);
    } catch (err) {
      showError(err?.message || "Không thể tải danh sách đánh giá & bình luận.");
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const switchSection = (sectionKey) => {
    setSearchParams({ section: sectionKey });
    setSelectedItem(null);
    closeFormTab();
  };

  const pendingReviewsCount = useMemo(
    () => reviews.filter((r) => r.status === "PENDING").length,
    [reviews]
  );

  const pendingCommentsCount = useMemo(
    () => comments.filter((c) => c.status === "PENDING").length,
    [comments]
  );

  const currentList = activeSection === "reviews" ? reviews : comments;

  const kpi = useMemo(() => {
    const pending = currentList.filter((i) => i.status === "PENDING").length;
    const approved = currentList.filter((i) => i.status === "APPROVED").length;
    const rejected = currentList.filter((i) => i.status === "REJECTED").length;
    return { total: currentList.length, pending, approved, rejected };
  }, [currentList]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentList.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        item.productName,
        item.userFullName,
        item.userEmail,
        item.content,
        item.adminReply,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [currentList, statusFilter, searchQuery]);

  const handleOpenDetail = (item) => {
    setSelectedItem(item);
    setReplyDraft(item.adminReply || "");
    setNoteDraft(item.adminNote || "");
    openFormTab(
      activeSection === "reviews"
        ? `#Duyệt đánh giá (${item.userFullName || "Khách"})`
        : `#Duyệt bình luận (${item.userFullName || "Khách"})`
    );
  };

  const applyUpdatedItem = (updated) => {
    if (activeSection === "reviews") {
      setReviews((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } else {
      setComments((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    }
    setSelectedItem((prev) => (prev?.id === updated.id ? updated : prev));
    window.dispatchEvent(new CustomEvent("admin:moderation-updated"));
  };

  const handleQuickModerate = async (item, nextStatus) => {
    setBusyId(item.id);
    try {
      const payload = {
        status: nextStatus,
        adminReply: item.adminReply ?? null,
        adminNote: item.adminNote ?? null,
      };
      const updated =
        activeSection === "reviews"
          ? await moderateReview(item.id, payload)
          : await moderateComment(item.id, payload);
      applyUpdatedItem(updated);
      showSuccess(
        nextStatus === "APPROVED"
          ? "Đã duyệt hiển thị công khai!"
          : "Đã từ chối mục này."
      );
    } catch (err) {
      showError(err?.message || "Không thể cập nhật trạng thái duyệt.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDetailModerate = async (nextStatus) => {
    if (!selectedItem) return;
    if (nextStatus === "REJECTED" && !noteDraft.trim()) {
      showError("Vui lòng nhập lý do từ chối vào ô Ghi chú duyệt.");
      return;
    }
    setBusyId(selectedItem.id);
    try {
      const payload = {
        status: nextStatus,
        adminReply: replyDraft.trim() || null,
        adminNote: noteDraft.trim() || null,
      };
      const updated =
        activeSection === "reviews"
          ? await moderateReview(selectedItem.id, payload)
          : await moderateComment(selectedItem.id, payload);
      applyUpdatedItem(updated);
      showSuccess(
        nextStatus === "APPROVED"
          ? "Đã duyệt & lưu phản hồi QTV!"
          : "Đã từ chối & lưu lý do!"
      );
    } catch (err) {
      showError(err?.message || "Không thể lưu kết quả duyệt.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm("Bạn chắc chắn muốn xóa vĩnh viễn mục này?")) return;
    setBusyId(item.id);
    try {
      if (activeSection === "reviews") {
        await deleteReview(item.id);
        setReviews((prev) => prev.filter((r) => r.id !== item.id));
      } else {
        await deleteComment(item.id);
        setComments((prev) => prev.filter((c) => c.id !== item.id));
      }
      if (selectedItem?.id === item.id) {
        setSelectedItem(null);
        closeFormTab();
      }
      window.dispatchEvent(new CustomEvent("admin:moderation-updated"));
      showSuccess("Đã xóa thành công!");
    } catch (err) {
      showError(err?.message || "Không thể xóa mục này.");
    } finally {
      setBusyId(null);
    }
  };

  if (isFormTabActive && selectedItem) {
    const statusMeta = STATUS_META[selectedItem.status] || {
      label: selectedItem.status,
      className: "",
    };
    return (
      <div className="rc-detail-panel">
        <div className="rc-header-row">
          <h3 style={{ margin: 0 }}>
            {activeSection === "reviews"
              ? "Chi tiết & Kiểm duyệt Đánh giá"
              : "Chi tiết & Kiểm duyệt Bình luận / Hỏi đáp"}
          </h3>
          <span className={`rc-status-badge ${statusMeta.className}`}>
            {statusMeta.label}
          </span>
        </div>

        <div className="rc-detail-meta">
          <div>
            <strong>Sản phẩm:</strong> {selectedItem.productName || "—"}
          </div>
          <div>
            <strong>Khách hàng:</strong> {selectedItem.userFullName || "—"} (
            {selectedItem.userEmail || "—"})
          </div>
          {activeSection === "reviews" && (
            <div>
              <strong>Đánh giá:</strong>{" "}
              <span className="rc-stars">{renderStars(selectedItem.rating)}</span> (
              {selectedItem.rating}/5)
              {selectedItem.verifiedPurchase && (
                <span className="rc-verified-tag" style={{ marginLeft: 8 }}>
                  Đã mua hàng
                </span>
              )}
            </div>
          )}
          <div>
            <strong>Ngày gửi:</strong>{" "}
            {selectedItem.createdAt ? formatDateTime(selectedItem.createdAt) : "—"}
          </div>
        </div>

        <div className="rc-detail-box">
          <h4>Nội dung khách hàng gửi</h4>
          {selectedItem.parentCommentId && (
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 6 }}>
              ↳ Phản hồi cho bình luận #{selectedItem.parentCommentId.slice(0, 8)}
            </div>
          )}
          <p className="rc-content-text">{selectedItem.content}</p>
          {selectedItem.imageUrl && (
            <a
              href={selectedItem.imageUrl}
              target="_blank"
              rel="noreferrer"
              style={{ display: "inline-block", marginTop: 8 }}
            >
              <img
                src={selectedItem.imageUrl}
                alt="Ảnh đánh giá"
                style={{
                  width: 96,
                  height: 96,
                  objectFit: "cover",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                }}
              />
            </a>
          )}
        </div>

        <div className="rc-detail-field">
          <label htmlFor="rc-admin-reply">
            Phản hồi của Quản Trị Viên (hiển thị công khai trên web dưới bài viết)
          </label>
          <textarea
            id="rc-admin-reply"
            placeholder="Nhập câu trả lời / phản hồi của PTechStore (hiển thị công khai với huy hiệu QTV)..."
            value={replyDraft}
            onChange={(e) => setReplyDraft(e.target.value)}
          />
        </div>

        <div className="rc-detail-field">
          <label htmlFor="rc-admin-note">
            Ghi chú nội bộ / Lý do từ chối (KHÔNG hiển thị công khai — chỉ hiện trong trang cá nhân khi bị Từ chối)
          </label>
          <textarea
            id="rc-admin-note"
            placeholder="Chỉ nhập khi từ chối (VD: Nội dung spam, không phù hợp)..."
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
          />
        </div>

        <div className="rc-detail-actions">
          <button
            type="button"
            className="rc-btn rc-btn--approve"
            disabled={busyId === selectedItem.id}
            onClick={() => handleDetailModerate("APPROVED")}
          >
            {selectedItem.status === "APPROVED" ? "Lưu phản hồi QTV" : "Duyệt hiển thị"}
          </button>
          <button
            type="button"
            className="rc-btn rc-btn--reject"
            disabled={busyId === selectedItem.id}
            onClick={() => handleDetailModerate("REJECTED")}
          >
            Từ chối
          </button>
          <button
            type="button"
            className="rc-btn rc-btn--delete"
            disabled={busyId === selectedItem.id}
            onClick={() => handleDelete(selectedItem)}
          >
            Xóa vĩnh viễn
          </button>
          <button
            type="button"
            className="rc-btn"
            onClick={() => {
              setSelectedItem(null);
              closeFormTab();
            }}
          >
            Quay lại danh sách
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rc-page">
      <div className="rc-header-row">
        <div className="rc-subtabs">
          <button
            type="button"
            className={`rc-subtab ${activeSection === "reviews" ? "is-active" : ""}`}
            onClick={() => switchSection("reviews")}
          >
            <span>Đánh giá (Rating)</span>
            {pendingReviewsCount > 0 && (
              <span className="rc-subtab-badge">{pendingReviewsCount}</span>
            )}
          </button>
          <button
            type="button"
            className={`rc-subtab ${activeSection === "comments" ? "is-active" : ""}`}
            onClick={() => switchSection("comments")}
          >
            <span>Bình luận & Hỏi đáp</span>
            {pendingCommentsCount > 0 && (
              <span className="rc-subtab-badge">{pendingCommentsCount}</span>
            )}
          </button>
        </div>

        <button type="button" className="rc-btn" onClick={fetchAll} disabled={loading}>
          {loading ? "Đang tải..." : "Làm mới"}
        </button>
      </div>

      <div className="rc-kpi-grid">
        <div className="rc-kpi-card">
          <span>Tổng cộng</span>
          <strong>{kpi.total}</strong>
        </div>
        <div className="rc-kpi-card rc-kpi-card--pending">
          <span>Chờ duyệt</span>
          <strong>{kpi.pending}</strong>
        </div>
        <div className="rc-kpi-card rc-kpi-card--approved">
          <span>Đã duyệt hiển thị</span>
          <strong>{kpi.approved}</strong>
        </div>
        <div className="rc-kpi-card rc-kpi-card--rejected">
          <span>Đã từ chối</span>
          <strong>{kpi.rejected}</strong>
        </div>
      </div>

      <div className="rc-toolbar">
        <div className="rc-status-pills">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`rc-pill ${statusFilter === opt.key ? "is-active" : ""}`}
              onClick={() => setStatusFilter(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          className="rc-search-input"
          placeholder="Tìm theo sản phẩm, khách hàng, nội dung..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="rc-table-wrap">
        {loading ? (
          <div className="rc-empty">Đang tải dữ liệu...</div>
        ) : filteredList.length === 0 ? (
          <div className="rc-empty">
            Chưa có {activeSection === "reviews" ? "đánh giá" : "bình luận"} nào khớp bộ lọc.
          </div>
        ) : (
          <table className="rc-table">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Khách hàng</th>
                {activeSection === "reviews" && <th>Số sao</th>}
                <th>Nội dung</th>
                <th>Trạng thái</th>
                <th>Ngày gửi</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredList.map((item) => {
                const statusMeta = STATUS_META[item.status] || {
                  label: item.status,
                  className: "",
                };
                return (
                  <tr key={item.id}>
                    <td>
                      <div className="rc-product-cell">
                        {item.productThumbnail && (
                          <img
                            src={item.productThumbnail}
                            alt={item.productName}
                            className="rc-product-thumb"
                          />
                        )}
                        <span className="rc-product-name">
                          {item.productName || "Sản phẩm"}
                        </span>
                      </div>
                    </td>
                    <td className="rc-user-cell">
                      <strong>{item.userFullName || "Khách hàng"}</strong>
                      <small>{item.userEmail}</small>
                    </td>
                    {activeSection === "reviews" && (
                      <td>
                        <div className="rc-stars">{renderStars(item.rating)}</div>
                        {item.verifiedPurchase && (
                          <span className="rc-verified-tag">Đã mua hàng</span>
                        )}
                      </td>
                    )}
                    <td className="rc-content-cell">
                      {item.parentCommentId && (
                        <div style={{ fontSize: 11.5, color: "#64748b", marginBottom: 3 }}>
                          ↳ Phản hồi bình luận
                        </div>
                      )}
                      <p className="rc-content-text">{item.content}</p>
                      {item.imageUrl && (
                        <a
                          href={item.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ display: "inline-block", marginTop: 6 }}
                        >
                          <img
                            src={item.imageUrl}
                            alt="Ảnh đánh giá"
                            style={{
                              width: 56,
                              height: 56,
                              objectFit: "cover",
                              borderRadius: 6,
                              border: "1px solid #cbd5e1",
                            }}
                          />
                        </a>
                      )}
                      {item.adminReply && (
                        <div className="rc-reply-preview">
                          <strong>QTV:</strong> {item.adminReply}
                        </div>
                      )}
                      {item.status === "REJECTED" && item.adminNote && (
                        <div className="rc-note-preview">
                          <strong>Lý do từ chối:</strong> {item.adminNote}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className={`rc-status-badge ${statusMeta.className}`}>
                        {statusMeta.label}
                      </span>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {item.createdAt ? formatDateTime(item.createdAt) : "—"}
                    </td>
                    <td>
                      <div className="rc-actions">
                        {item.status !== "APPROVED" && (
                          <button
                            type="button"
                            className="rc-btn rc-btn--approve"
                            disabled={busyId === item.id}
                            onClick={() => handleQuickModerate(item, "APPROVED")}
                          >
                            Duyệt
                          </button>
                        )}
                        {item.status !== "REJECTED" && (
                          <button
                            type="button"
                            className="rc-btn rc-btn--reject"
                            disabled={busyId === item.id}
                            onClick={() => handleOpenDetail(item)}
                          >
                            Từ chối
                          </button>
                        )}
                        <button
                          type="button"
                          className="rc-btn rc-btn--detail"
                          onClick={() => handleOpenDetail(item)}
                        >
                          Chi tiết / Trả lời
                        </button>
                        <button
                          type="button"
                          className="rc-btn rc-btn--delete"
                          disabled={busyId === item.id}
                          onClick={() => handleDelete(item)}
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default ReviewsComments;
