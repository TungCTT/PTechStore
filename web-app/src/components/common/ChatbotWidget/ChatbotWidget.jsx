import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  formatVND,
  resolveProductImage,
} from "../../category/categoryData";
import {
  clearChatHistory,
  getChatHistory,
  sendChatMessage,
} from "../../../services/chatbotService";
import "./ChatbotWidget.css";

const CHAT_SESSION_STORAGE_KEY = "ptech_chat_session_id_v1";

const DEFAULT_GREETING = {
  id: "bot-welcome",
  role: "bot",
  text: "Chào bạn, bạn cần hỗ trợ gì",
};

const QUICK_PROMPTS = [
  "Tư vấn Laptop tầm 20 triệu",
  "Gợi ý Card màn hình chơi game",
  "Tôi muốn yêu cầu hoàn tiền",
];

const createSessionId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ptech-${crypto.randomUUID()}`;
  }
  return `ptech-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
};

const getOrCreateSessionId = () => {
  try {
    const existing = localStorage.getItem(CHAT_SESSION_STORAGE_KEY);
    if (existing) return existing;
    const nextId = createSessionId();
    localStorage.setItem(CHAT_SESSION_STORAGE_KEY, nextId);
    return nextId;
  } catch {
    return createSessionId();
  }
};

function FormattedText({ text }) {
  const lines = String(text || "").split("\n");
  return (
    <>
      {lines.map((line, lineIdx) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={lineIdx} className="chatbot-line">
            {parts.map((part, partIdx) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return <strong key={partIdx}>{part.slice(2, -2)}</strong>;
              }
              return <span key={partIdx}>{part}</span>;
            })}
          </p>
        );
      })}
    </>
  );
}

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [sessionId, setSessionId] = useState(() => getOrCreateSessionId());
  const [messages, setMessages] = useState([DEFAULT_GREETING]);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const hasUserChatted = messages.some((m) => m.role === "user");

  useEffect(() => {
    const handleOpenEvent = () => setIsOpen(true);
    window.addEventListener("ptech:open-chatbot", handleOpenEvent);
    return () => {
      window.removeEventListener("ptech:open-chatbot", handleOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || historyLoaded) return undefined;
    let active = true;

    getChatHistory(sessionId)
      .then((data) => {
        if (!active) return;
        const saved = Array.isArray(data?.messages) ? data.messages : [];
        if (saved.length > 0) {
          const restored = saved.map((m, idx) => ({
            id: `hist-${idx}`,
            role: m.role === "user" ? "user" : "bot",
            text: m.content || "",
          }));
          setMessages([DEFAULT_GREETING, ...restored]);
        }
        setHistoryLoaded(true);
      })
      .catch(() => {
        if (active) setHistoryLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [isOpen, historyLoaded, sessionId]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      inputRef.current?.focus();
    }
  }, [isOpen, messages, isSending]);

  const handleSend = useCallback(
    async (rawText) => {
      const text = (rawText ?? inputValue).trim();
      if (!text || isSending) return;

      const userMsg = {
        id: `u-${Date.now()}`,
        role: "user",
        text,
      };

      setMessages((prev) => [...prev, userMsg]);
      if (rawText === undefined) {
        setInputValue("");
      }
      setIsSending(true);

      try {
        const res = await sendChatMessage({ message: text, sessionId });
        const botMsg = {
          id: `b-${Date.now()}`,
          role: "bot",
          text: res?.answer || "Xin lỗi, mình chưa nhận được phản hồi phù hợp.",
          products: Array.isArray(res?.recommended_products)
            ? res.recommended_products
            : [],
          refundTicket: res?.refund_ticket || null,
        };
        setMessages((prev) => [...prev, botMsg]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `b-err-${Date.now()}`,
            role: "bot",
            text: "Hiện tại trợ lý ảo đang tạm gián đoạn kết nối. Bạn vui lòng thử lại sau ít phút hoặc liên hệ hotline 1800 0000 để được hỗ trợ ngay nhé!",
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [inputValue, isSending, sessionId]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSend();
  };

  const handleResetChat = async () => {
    try {
      await clearChatHistory(sessionId);
    } catch {
      // Ignore if chatbot server is offline
    }
    const nextId = createSessionId();
    try {
      localStorage.setItem(CHAT_SESSION_STORAGE_KEY, nextId);
    } catch {
      // Ignore storage error
    }
    setSessionId(nextId);
    setMessages([DEFAULT_GREETING]);
    setHistoryLoaded(true);
    setInputValue("");
  };

  return (
    <div className="chatbot-widget-root">
      {isOpen && (
        <div
          className="chatbot-window"
          role="dialog"
          aria-label="Hỗ trợ trực tuyến PTechStore"
        >
          {/* Header */}
          <div className="chatbot-header">
            <div className="chatbot-header-left">
              <span className="chatbot-header-avatar" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                  <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                </svg>
              </span>
              <div className="chatbot-header-meta">
                <strong>Hỗ trợ PTechStore</strong>
                <span className="chatbot-header-status">
                  <i className="chatbot-status-dot" />
                  <span>Trợ lý AI sẵn sàng hỗ trợ</span>
                </span>
              </div>
            </div>

            <div className="chatbot-header-actions">
              <button
                type="button"
                className="chatbot-icon-btn"
                onClick={handleResetChat}
                title="Làm mới cuộc trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="23 4 23 10 17 10" />
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </svg>
              </button>
              <button
                type="button"
                className="chatbot-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Đóng hộp thoại"
                aria-label="Đóng hộp thoại"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Pre-chat Top Intro Banner (hiển thị trước khi chat) */}
          {!hasUserChatted && (
            <div className="chatbot-intro-banner">
              <p className="chatbot-intro-text">
                Gợi ý sản phẩm phù hợp, hỗ trợ hoàn tiền nhanh chóng
              </p>
              <div className="chatbot-quick-chips">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="chatbot-quick-chip"
                    onClick={() => handleSend(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages List */}
          <div className="chatbot-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`chatbot-msg-row ${
                  msg.role === "user"
                    ? "chatbot-msg-row--user"
                    : "chatbot-msg-row--bot"
                }`}
              >
                <div className="chatbot-bubble">
                  <FormattedText text={msg.text} />
                </div>

                {Array.isArray(msg.products) && msg.products.length > 0 && (
                  <div className="chatbot-products-list">
                    {msg.products.map((prod, idx) => {
                      const imgUrl =
                        prod.image_url && !prod.image_url.includes("placehold.co")
                          ? prod.image_url
                          : resolveProductImage(
                              {
                                name: prod.name,
                                category: { slug: prod.category?.toLowerCase() },
                              },
                              idx
                            );

                      return (
                        <Link
                          key={prod.product_id || idx}
                          to={`/products/${prod.product_id}`}
                          className="chatbot-prod-card"
                          onClick={() => setIsOpen(false)}
                        >
                          <img src={imgUrl} alt={prod.name} loading="lazy" />
                          <div className="chatbot-prod-info">
                            <span className="chatbot-prod-name">
                              {prod.name}
                            </span>
                            <div className="chatbot-prod-meta">
                              <span className="chatbot-prod-price">
                                {formatVND(prod.min_price)}
                              </span>
                              <span
                                className={`chatbot-prod-stock ${
                                  prod.in_stock ? "" : "is-out"
                                }`}
                              >
                                {prod.in_stock ? "Còn hàng" : "Hết hàng"}
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {msg.refundTicket && (
                  <div className="chatbot-ticket-card">
                    <strong>Phiếu hoàn tiền đã ghi nhận</strong>
                    {msg.refundTicket.orderCode && (
                      <div>Mã đơn: {msg.refundTicket.orderCode}</div>
                    )}
                    {msg.refundTicket.status && (
                      <div>Trạng thái: {msg.refundTicket.status}</div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {isSending && (
              <div className="chatbot-msg-row chatbot-msg-row--bot">
                <div className="chatbot-bubble">
                  <div className="chatbot-typing" aria-label="Đang trả lời">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Form */}
          <form className="chatbot-input-bar" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              className="chatbot-input"
              placeholder="Nhập câu hỏi của bạn..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isSending}
              aria-label="Nhập câu hỏi hỗ trợ"
            />
            <button
              type="submit"
              className="chatbot-send-btn"
              disabled={!inputValue.trim() || isSending}
              aria-label="Gửi tin nhắn"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* Floating Bottom-Left Button ("Hỗ trợ" + Headset icon) */}
      <button
        type="button"
        className="chatbot-trigger-btn"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Mở hộp thoại hỗ trợ"
      >
        <span>Hỗ trợ</span>
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </svg>
      </button>
    </div>
  );
}
