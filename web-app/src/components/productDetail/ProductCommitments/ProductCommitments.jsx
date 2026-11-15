import "./ProductCommitments.css";

export default function ProductCommitments({ commitments = [] }) {
  return (
    <div className="pdp-section-block">
      <h2 className="pdp-section-heading">Cam kết sản phẩm</h2>
      <div className="pdp-commitments-grid">
        {commitments.map((item, idx) => (
          <div key={idx} className="pdp-commitment-card">
            <div className="pdp-commitment-icon">
              {item.icon === "device" && (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2"
                >
                  <rect x="6" y="2" width="12" height="20" rx="2" />
                  <path d="M12 18h.01" />
                </svg>
              )}
              {item.icon === "shield" && (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2"
                >
                  <path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              )}
              {item.icon === "box" && (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9 12h6M12 9v6" />
                </svg>
              )}
              {item.icon === "tag" && (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="2"
                >
                  <path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z" />
                  <circle cx="7" cy="7" r="1.5" fill="#fff" />
                </svg>
              )}
            </div>
            <div className="pdp-commitment-text">{item.content}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

