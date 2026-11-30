import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createProductComment,
  getProductComments,
} from "../../../services/reviewCommentService";
import "./ProductQaSection.css";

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

export default function ProductQaSection({
  productId,
  isAuthenticated,
  onRequireAuth,
  onNotifySuccess,
  onNotifyError,
}) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);

  const loadComments = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const list = await getProductComments(productId);
      setComments(Array.isArray(list) ? list : []);
    } catch {
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadComments();
    setReplyingToId(null);
    setReplyText("");
  }, [loadComments]);

  const threads = useMemo(() => {
    const byId = new Map();
    const childrenMap = new Map();
    comments.forEach((c) => {
      byId.set(c.id, c);
      if (c.parentCommentId) {
        const arr = childrenMap.get(c.parentCommentId) || [];
        arr.push(c);
        childrenMap.set(c.parentCommentId, arr);
      }
    });

    const roots = comments.filter(
      (c) => !c.parentCommentId || !byId.has(c.parentCommentId)
    );

    return roots.map((root) => ({
      ...root,
      childReplies: (childrenMap.get(root.id) || []).slice().reverse(),
    }));
  }, [comments]);

  const handleSendQuestion = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    const trimmed = questionText.trim();
    if (!trimmed) {
      onNotifyError?.("Vui lòng nhập nội dung bình luận / câu hỏi!");
      return;
    }

    setSubmitting(true);
    try {
      await createProductComment({
        targetId: productId,
        content: trimmed,
      });
      setQuestionText("");
      onNotifySuccess?.(
        "Đã gửi bình luận! Bình luận của bạn đang chờ quản trị viên duyệt trước khi hiển thị."
      );
    } catch (err) {
      onNotifyError?.(err?.message || "Không thể gửi bình luận lúc này.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenReply = (commentId) => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    setReplyingToId((prev) => (prev === commentId ? null : commentId));
    setReplyText("");
  };

  const handleSendReply = async (e, parentCommentId) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    const trimmed = replyText.trim();
    if (!trimmed) {
      onNotifyError?.("Vui lòng nhập nội dung phản hồi!");
      return;
    }

    setSubmittingReply(true);
    try {
      await createProductComment({
        targetId: productId,
        parentCommentId,
        content: trimmed,
      });
      setReplyText("");
      setReplyingToId(null);
      onNotifySuccess?.(
        "Đã gửi phản hồi! Phản hồi của bạn đang chờ quản trị viên duyệt trước khi hiển thị."
      );
    } catch (err) {
      onNotifyError?.(err?.message || "Không thể gửi phản hồi lúc này.");
    } finally {
      setSubmittingReply(false);
    }
  };

  return (
    <section className="pdp-qa-section" id="pdp-qa">
      <h2 className="pdp-section-heading">Bình luận & Hỏi đáp</h2>
      <div className="pdp-qa-card">
        <div className="pdp-qa-ask-box">
          <div className="pdp-qa-mascot">💬</div>
          <div className="pdp-qa-ask-content">
            <h3>Đặt câu hỏi hoặc bình luận về sản phẩm</h3>
            <p>
              PTechStore sẽ kiểm duyệt và phản hồi câu hỏi của bạn trong thời gian sớm nhất.
              Bạn có thể xem lại trạng thái duyệt trong mục Tài khoản → Đánh giá & Bình luận.
            </p>
            <form className="pdp-qa-form" onSubmit={handleSendQuestion}>
              <input
                type="text"
                placeholder={
                  isAuthenticated
                    ? "Viết bình luận hoặc câu hỏi của bạn tại đây..."
                    : "Đăng nhập để gửi bình luận hoặc đặt câu hỏi..."
                }
                maxLength={1500}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
              />
              <button
                type="submit"
                className="pdp-btn-send-qa"
                disabled={submitting}
              >
                <span>{submitting ? "Đang gửi..." : "Gửi bình luận"}</span>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </form>
          </div>
        </div>

        <div className="pdp-qa-list">
          {loading ? (
            <p className="pdp-qa-empty-text">Đang tải bình luận...</p>
          ) : threads.length === 0 ? (
            <p className="pdp-qa-empty-text">
              Chưa có bình luận nào được duyệt cho sản phẩm này. Hãy là người đầu tiên đặt câu hỏi!
            </p>
          ) : (
            threads.map((item) => {
              const initial = (item.userFullName || "K").trim().charAt(0).toUpperCase();
              return (
                <div key={item.id} className="pdp-qa-thread">
                  <div className="pdp-qa-user-row">
                    <span className="pdp-qa-avatar">{initial}</span>
                    <strong>{item.userFullName || "Khách hàng"}</strong>
                    <span className="pdp-qa-time">
                      🕒 {formatDateTimeVN(item.createdAt)}
                    </span>
                  </div>
                  <div className="pdp-qa-question-body">
                    <p>{item.content}</p>
                    <button
                      type="button"
                      className="pdp-qa-reply-btn"
                      onClick={() => handleOpenReply(item.id)}
                    >
                      💬 Phản hồi
                    </button>
                  </div>

                  {replyingToId === item.id && (
                    <form
                      className="pdp-qa-form pdp-qa-reply-form"
                      onSubmit={(e) => handleSendReply(e, item.id)}
                    >
                      <input
                        type="text"
                        placeholder="Viết phản hồi của bạn..."
                        maxLength={1500}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="pdp-btn-send-qa"
                        disabled={submittingReply}
                      >
                        {submittingReply ? "Đang gửi..." : "Gửi"}
                      </button>
                    </form>
                  )}

                  {item.adminReply && (
                    <div className="pdp-qa-reply-box">
                      <div className="pdp-qa-user-row">
                        <span className="pdp-qa-avatar pdp-qa-avatar--admin">P</span>
                        <strong>{item.adminReplyBy || "Quản Trị Viên"}</strong>
                        <span className="pdp-qtv-badge">QTV</span>
                        {item.adminRepliedAt && (
                          <span className="pdp-qa-time">
                            🕒 {formatDateTimeVN(item.adminRepliedAt)}
                          </span>
                        )}
                      </div>
                      <div className="pdp-qa-reply-text">
                        {String(item.adminReply)
                          .split("\n")
                          .map((line, i) => (
                            <p key={i}>{line}</p>
                          ))}
                      </div>
                    </div>
                  )}

                  {item.childReplies.map((rep) => {
                    const repInitial = (rep.userFullName || "K")
                      .trim()
                      .charAt(0)
                      .toUpperCase();
                    return (
                      <div key={rep.id} className="pdp-qa-reply-box">
                        <div className="pdp-qa-user-row">
                          <span className="pdp-qa-avatar">{repInitial}</span>
                          <strong>{rep.userFullName || "Khách hàng"}</strong>
                          <span className="pdp-qa-time">
                            🕒 {formatDateTimeVN(rep.createdAt)}
                          </span>
                        </div>
                        <div className="pdp-qa-reply-text">
                          <p>{rep.content}</p>
                        </div>

                        {rep.adminReply && (
                          <div className="pdp-qa-reply-box">
                            <div className="pdp-qa-user-row">
                              <span className="pdp-qa-avatar pdp-qa-avatar--admin">P</span>
                              <strong>{rep.adminReplyBy || "Quản Trị Viên"}</strong>
                              <span className="pdp-qtv-badge">QTV</span>
                              {rep.adminRepliedAt && (
                                <span className="pdp-qa-time">
                                  🕒 {formatDateTimeVN(rep.adminRepliedAt)}
                                </span>
                              )}
                            </div>
                            <div className="pdp-qa-reply-text">
                              {String(rep.adminReply)
                                .split("\n")
                                .map((line, i) => (
                                  <p key={i}>{line}</p>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
