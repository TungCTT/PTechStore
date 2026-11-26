import "./ProductStoreAndPaymentInfo.css";

export default function ProductStoreAndPaymentInfo({ currentPrice = 0 }) {
  const isFreeShip = Number(currentPrice) >= 300000;

  return (
    <div className="pdp-info-stack">
      {/* Thông tin giao hàng & Nhận hàng */}
      <div className="pdp-info-card">
        <div className="pdp-info-card-header">
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#d70018"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="1" y="3" width="15" height="13" />
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="18.5" cy="18.5" r="2.5" />
          </svg>
          <span>Thông tin giao hàng &amp; Nhận hàng</span>
        </div>

        <ul className="pdp-delivery-list">
          <li>
            <span className="pdp-delivery-dot" />
            <div>
              <strong>Nhận tại cửa hàng (Miễn phí):</strong> PTechStore —{" "}
              <span>Trần Phú, Hà Đông, Hà Nội</span>
            </div>
          </li>
          <li>
            <span className="pdp-delivery-dot" />
            <div className="pdp-delivery-row">
              <div>
                <strong>Giao hàng tận nơi:</strong> Miễn phí cho đơn từ{" "}
                <strong>300.000đ</strong> (phí tiêu chuẩn{" "}
                <strong>30.000đ</strong> dưới 300.000đ)
              </div>
              {isFreeShip && (
                <span className="pdp-freeship-badge">Miễn phí vận chuyển</span>
              )}
            </div>
          </li>
        </ul>
      </div>

      {/* Phương thức thanh toán hỗ trợ */}
      <div className="pdp-info-card">
        <div className="pdp-info-card-header">
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#d70018"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <line x1="2" y1="10" x2="22" y2="10" />
          </svg>
          <span>Phương thức thanh toán hỗ trợ</span>
        </div>

        <div className="pdp-payment-methods-grid">
          <div className="pdp-pm-mini-card">
            <span className="pdp-pm-badge is-vnpay">VNPAY</span>
            <div className="pdp-pm-text">
              <strong>Thanh toán VNPAY</strong>
              <span>VNPay-QR, ATM nội địa, Visa / MasterCard / JCB</span>
            </div>
          </div>
          <div className="pdp-pm-mini-card">
            <span className="pdp-pm-badge is-cod">COD</span>
            <div className="pdp-pm-text">
              <strong>Thanh toán khi nhận hàng</strong>
              <span>Tiền mặt khi giao hàng hoặc tại cửa hàng</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
