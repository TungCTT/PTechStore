import { useState } from "react";
import { INITIAL_QA } from "../productDetailData";
import "./ProductQaSection.css";

export default function ProductQaSection({ onNotify }) {
  const [qaList, setQaList] = useState(INITIAL_QA);
  const [questionText, setQuestionText] = useState("");

  const handleSendQuestion = (e) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    setQaList((prev) => [
      {
        id: `qa-${Date.now()}`,
        author: "Khách hàng",
        initial: "K",
        timeAgo: "Vừa xong",
        question: questionText.trim(),
        replies: [
          {
            id: `rep-${Date.now()}`,
            author: "Quản Trị Viên",
            isAdmin: true,
            timeAgo: "Vừa xong",
            content:
              "Dạ PTechStore đã nhận được câu hỏi của anh/chị và sẽ phản hồi chi tiết trong ít phút ạ!",
          },
        ],
      },
      ...prev,
    ]);
    setQuestionText("");
    onNotify?.("Đã gửi câu hỏi thành công!");
  };

  return (
    <section className="pdp-qa-section" id="pdp-qa">
      <h2 className="pdp-section-heading">Hỏi và đáp</h2>
      <div className="pdp-qa-card">
        <div className="pdp-qa-ask-box">
          <div className="pdp-qa-mascot">🤖</div>
          <div className="pdp-qa-ask-content">
            <h3>Hãy đặt câu hỏi cho chúng tôi</h3>
            <p>
              PTechStore sẽ phản hồi trong vòng 1 giờ. Nếu Quý khách gửi câu hỏi sau 22h,
              chúng tôi sẽ trả lời vào sáng hôm sau. Thông tin có thể thay đổi theo thời
              gian, vui lòng đặt câu hỏi để nhận được cập nhật mới nhất!
            </p>
            <form className="pdp-qa-form" onSubmit={handleSendQuestion}>
              <input
                type="text"
                placeholder="Viết câu hỏi của bạn tại đây"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
              />
              <button type="submit" className="pdp-btn-send-qa">
                <span>Gửi câu hỏi</span>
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
          {qaList.map((item) => (
            <div key={item.id} className="pdp-qa-thread">
              <div className="pdp-qa-user-row">
                <span className="pdp-qa-avatar">{item.initial}</span>
                <strong>{item.author}</strong>
                <span className="pdp-qa-time">🕒 {item.timeAgo}</span>
              </div>
              <div className="pdp-qa-question-body">
                <p>{item.question}</p>
                <button type="button" className="pdp-qa-reply-btn">
                  💬 Phản hồi
                </button>
                <div className="pdp-qa-collapse-label">Thu gọn phản hồi ∧</div>
              </div>

              {item.replies.map((rep) => (
                <div key={rep.id} className="pdp-qa-reply-box">
                  <div className="pdp-qa-user-row">
                    <span className="pdp-qa-avatar pdp-qa-avatar--admin">P</span>
                    <strong>{rep.author}</strong>
                    {rep.isAdmin && <span className="pdp-qtv-badge">QTV</span>}
                    <span className="pdp-qa-time">🕒 {rep.timeAgo}</span>
                  </div>
                  <div className="pdp-qa-reply-text">
                    {rep.content.split("\n").map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

