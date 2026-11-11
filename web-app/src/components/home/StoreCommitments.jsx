const COMMITMENTS = [
  {
    title: "Hàng chính hãng",
    desc: "Bảo hành theo chính sách nhà sản xuất.",
    icon: (
      <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#1d1d1f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
        <path d="M8.5 12l2.5 2.5 4.5-5" />
      </svg>
    ),
  },
  {
    title: "Giao hàng toàn quốc",
    desc: "Đóng gói chống sốc cho linh kiện dễ vỡ.",
    icon: (
      <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#1d1d1f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" />
        <circle cx="7" cy="17.5" r="1.8" />
        <circle cx="17" cy="17.5" r="1.8" />
      </svg>
    ),
  },
  {
    title: "Trả góp linh hoạt",
    desc: "Thanh toán qua thẻ tín dụng hoặc công ty tài chính.",
    icon: (
      <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#1d1d1f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M3 10h18M7 15h4" />
      </svg>
    ),
  },
  {
    title: "Hỗ trợ lắp ráp",
    desc: "Kiểm tra và cài đặt trước khi giao máy.",
    icon: (
      <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#1d1d1f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
        <rect x="3" y="14" width="4" height="6" rx="1.5" />
        <rect x="17" y="14" width="4" height="6" rx="1.5" />
      </svg>
    ),
  },
];

export default function StoreCommitments() {
  return (
    <section aria-label="Cam kết của cửa hàng" className="container section-block">
      <div className="commitments-box">
        {COMMITMENTS.map((item) => (
          <div key={item.title} className="commitments-box__item">
            <div className="commitments-box__icon">{item.icon}</div>
            <div>
              <p className="commitments-box__title">{item.title}</p>
              <p className="commitments-box__desc">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
