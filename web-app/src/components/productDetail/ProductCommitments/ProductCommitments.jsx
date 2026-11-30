import "./ProductCommitments.css";

export default function ProductCommitments({ brandName = "Chính hãng" }) {
  const policies = [
    {
      icon: "device",
      title: "Hàng chính hãng 100%",
      content: (
        <>
          Sản phẩm thương hiệu <strong>{brandName}</strong> mới 100%, nguyên hộp,
          đầy đủ phụ kiện tiêu chuẩn từ nhà sản xuất.
        </>
      ),
    },
    {
      icon: "shield",
      title: "Hỗ trợ hoàn trả trong 7 ngày",
      content: (
        <>
          Hỗ trợ gửi yêu cầu hoàn trả trực tuyến trong vòng{" "}
          <strong>7 ngày</strong> kể từ khi nhận hàng nếu sản phẩm/đơn hàng gặp
          sự cố.
        </>
      ),
    },
    {
      icon: "truck",
      title: "Miễn phí vận chuyển đơn từ 300.000đ",
      content: (
        <>
          Giao hàng tận nơi toàn quốc (phí tiêu chuẩn 30.000đ dưới 300.000đ)
          hoặc nhận trực tiếp tại cửa hàng{" "}
          <strong>Trần Phú, Hà Đông, Hà Nội</strong>.
        </>
      ),
    },
    {
      icon: "card",
      title: "Thanh toán linh hoạt & an toàn",
      content: (
        <>
          Hỗ trợ thanh toán khi nhận hàng (<strong>COD</strong>) và thanh toán
          trực tuyến qua <strong>VNPAY</strong> (VNPay-QR, ATM nội địa,
          Visa/MasterCard/JCB).
        </>
      ),
    },
  ];

  return (
    <div className="pdp-section-block" id="pdp-warranty">
      <h2 className="pdp-section-heading">Chính sách &amp; Cam kết PTechStore</h2>
      <div className="pdp-commitments-grid">
        {policies.map((item) => (
          <div key={item.icon} className="pdp-commitment-card">
            <div className="pdp-commitment-head">
              <div className="pdp-commitment-icon">
                {item.icon === "device" && (
                  <svg
                    width="17"
                    height="17"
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
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2"
                  >
                    <path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" />
                    <path d="M9 12l2 2 4-4" />
                  </svg>
                )}
                {item.icon === "truck" && (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="1" y="3" width="15" height="13" />
                    <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                    <circle cx="5.5" cy="18.5" r="2.5" />
                    <circle cx="18.5" cy="18.5" r="2.5" />
                  </svg>
                )}
                {item.icon === "card" && (
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                )}
              </div>
              <strong className="pdp-commitment-title">{item.title}</strong>
            </div>
            <div className="pdp-commitment-text">{item.content}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
