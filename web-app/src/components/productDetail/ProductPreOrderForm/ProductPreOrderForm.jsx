import "./ProductPreOrderForm.css";

export const POST_LOGIN_REDIRECT_KEY = "ptech_post_login_redirect";

export default function ProductPreOrderForm({
  quantity = 1,
  onChangeQuantity,
  maxStock = null,
  isOutOfStock = false,
  onBuyNow,
  onAddToCart,
  showAuthModal = false,
  onCloseAuthModal,
  onGoToAuth,
}) {
  const safeMax = maxStock != null && maxStock > 0 ? maxStock : null;
  const canDecrease = !isOutOfStock && quantity > 1;
  const canIncrease =
    !isOutOfStock && (safeMax == null || quantity < safeMax);

  const handleInputChange = (e) => {
    const raw = parseInt(e.target.value, 10);
    if (Number.isNaN(raw) || raw < 1) {
      onChangeQuantity?.(1);
      return;
    }
    const clamped = safeMax != null ? Math.min(raw, safeMax) : raw;
    onChangeQuantity?.(clamped);
  };

  return (
    <div className="pdp-shipping-and-actions">
      {/* Bộ chọn số lượng */}
      <div className="pdp-qty-row">
        <span className="pdp-qty-label">Số lượng</span>
        <div className="pdp-qty-controls-wrap">
          <div className="pdp-qty-box">
            <button
              type="button"
              className="pdp-qty-btn"
              aria-label="Giảm số lượng"
              disabled={!canDecrease}
              onClick={() => onChangeQuantity?.(Math.max(1, quantity - 1))}
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={safeMax ?? undefined}
              value={quantity}
              disabled={isOutOfStock}
              onChange={handleInputChange}
              className="pdp-qty-input"
              aria-label="Số lượng sản phẩm"
            />
            <button
              type="button"
              className="pdp-qty-btn"
              aria-label="Tăng số lượng"
              disabled={!canIncrease}
              onClick={() =>
                onChangeQuantity?.(
                  safeMax != null ? Math.min(safeMax, quantity + 1) : quantity + 1
                )
              }
            >
              +
            </button>
          </div>
          {safeMax != null && !isOutOfStock && (
            <span className="pdp-qty-hint">Tối đa {safeMax} sản phẩm</span>
          )}
        </div>
      </div>

      {/* Cụm 2 nút hành động: MUA NGAY | Thêm vào giỏ */}
      <div className="pdp-buy-actions-row">
        <button
          type="button"
          className="pdp-btn-buy-now"
          disabled={isOutOfStock}
          onClick={onBuyNow}
        >
          <strong>{isOutOfStock ? "HẾT HÀNG" : "MUA NGAY"}</strong>
          <span>
            {isOutOfStock
              ? "Sản phẩm tạm hết hàng"
              : "Giao hàng tận nơi hoặc nhận tại cửa hàng"}
          </span>
        </button>

        <button
          type="button"
          className="pdp-btn-add-cart"
          disabled={isOutOfStock}
          onClick={onAddToCart}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            <line x1="12" y1="9" x2="12" y2="15" />
            <line x1="9" y1="12" x2="15" y2="12" />
          </svg>
          <span>Thêm vào giỏ</span>
        </button>
      </div>

      {/* Modal yêu cầu đăng nhập PTech */}
      {showAuthModal && (
        <div
          className="pdp-smember-modal-overlay"
          onClick={onCloseAuthModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="smember-modal-title"
        >
          <div
            className="pdp-smember-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="pdp-smember-modal-close"
              onClick={onCloseAuthModal}
              aria-label="Đóng"
            >
              ✕
            </button>

            <h3 id="smember-modal-title" className="pdp-smember-modal-title">
              PTech
            </h3>

            {/* Mascot PTech SVG */}
            <div className="pdp-smember-mascot-wrap" aria-hidden="true">
              <svg viewBox="0 0 120 120" width="90" height="90">
                {/* Antennae */}
                <path
                  d="M48 22 C42 10, 34 10, 32 16"
                  fill="none"
                  stroke="#d70018"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <circle cx="32" cy="16" r="4" fill="#d70018" />
                <path
                  d="M72 22 C78 10, 86 10, 88 16"
                  fill="none"
                  stroke="#d70018"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <circle cx="88" cy="16" r="4" fill="#d70018" />

                {/* Head helmet */}
                <rect
                  x="30"
                  y="20"
                  width="60"
                  height="46"
                  rx="23"
                  fill="#ffffff"
                  stroke="#1e293b"
                  strokeWidth="3"
                />
                <path
                  d="M36 28 Q60 18 84 28"
                  fill="none"
                  stroke="#d70018"
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* Eyes */}
                <circle cx="47" cy="43" r="6.5" fill="#1e293b" />
                <circle cx="45" cy="41" r="2.2" fill="#ffffff" />
                <circle cx="73" cy="43" r="6.5" fill="#1e293b" />
                <circle cx="71" cy="41" r="2.2" fill="#ffffff" />

                {/* Happy smile */}
                <path
                  d="M52 53 Q60 60 68 53"
                  fill="none"
                  stroke="#d70018"
                  strokeWidth="3"
                  strokeLinecap="round"
                />

                {/* Body jersey */}
                <rect
                  x="41"
                  y="65"
                  width="38"
                  height="30"
                  rx="10"
                  fill="#d70018"
                  stroke="#1e293b"
                  strokeWidth="2.8"
                />
                <text
                  x="60"
                  y="85"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="16"
                  fontWeight="900"
                >
                  P
                </text>

                {/* Waving hands */}
                <circle
                  cx="31"
                  cy="72"
                  r="7"
                  fill="#d70018"
                  stroke="#1e293b"
                  strokeWidth="2.5"
                />
                <circle
                  cx="89"
                  cy="68"
                  r="7"
                  fill="#d70018"
                  stroke="#1e293b"
                  strokeWidth="2.5"
                />

                {/* Shoes */}
                <ellipse
                  cx="50"
                  cy="103"
                  rx="9"
                  ry="6"
                  fill="#ffffff"
                  stroke="#1e293b"
                  strokeWidth="2.5"
                />
                <ellipse
                  cx="70"
                  cy="103"
                  rx="9"
                  ry="6"
                  fill="#d70018"
                  stroke="#1e293b"
                  strokeWidth="2.5"
                />
              </svg>
            </div>

            <p className="pdp-smember-modal-desc">
              Vui lòng đăng nhập tài khoản PTech để xem ưu đãi và thanh toán
              dễ dàng hơn.
            </p>

            <div className="pdp-smember-modal-actions">
              <button
                type="button"
                className="pdp-smember-btn-register"
                onClick={() => onGoToAuth?.("/register")}
              >
                Đăng ký
              </button>
              <button
                type="button"
                className="pdp-smember-btn-login"
                onClick={() => onGoToAuth?.("/login")}
              >
                Đăng nhập
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
