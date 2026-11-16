import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../../hooks/useAuth";
import { useAppDispatch } from "../../../redux/hooks";
import { addItemToCart } from "../../../redux/slices/cartSlice";
import "./ProductPreOrderForm.css";

export const POST_LOGIN_REDIRECT_KEY = "ptech_post_login_redirect";

export default function ProductPreOrderForm({
  product,
  selectedVariant,
  selectedVersion,
  selectedColor,
  currentPrice,
  onNotify,
}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);

  const requireAuthOrRun = (callback) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    callback();
  };

  const handleGoToAuth = (targetPath) => {
    const returnUrl = `${location.pathname}${location.search || ""}`;
    try {
      sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, returnUrl);
    } catch {
      // Ignore storage error
    }
    setShowAuthModal(false);
    navigate(targetPath, {
      state: { from: location },
    });
  };

  const handleAddToCart = () => {
    requireAuthOrRun(async () => {
      try {
        await dispatch(
          addItemToCart({
            product,
            variant: selectedVariant,
            selectedVersion,
            selectedColor,
            price: currentPrice,
            quantity: 1,
          })
        ).unwrap();
        onNotify?.("Đã thêm sản phẩm vào giỏ hàng!");
      } catch (err) {
        onNotify?.(err?.message || "Không thể thêm sản phẩm vào giỏ hàng!");
      }
    });
  };

  const handleBuyNow = () => {
    requireAuthOrRun(async () => {
      try {
        const result = await dispatch(
          addItemToCart({
            product,
            variant: selectedVariant,
            selectedVersion,
            selectedColor,
            price: currentPrice,
            quantity: 1,
          })
        ).unwrap();

        const targetVariantId = result?.addedVariantId || selectedVariant?.id;

        navigate("/cart", {
          state: { autoSelectVariantId: String(targetVariantId) },
        });
      } catch (err) {
        onNotify?.(err?.message || "Không thể thêm sản phẩm vào giỏ hàng!");
      }
    });
  };

  return (
    <div className="pdp-shipping-and-actions">
      {/* Thông tin vận chuyển */}
      <div className="pdp-shipping-box">
        <div className="pdp-shipping-title">Thông tin vận chuyển</div>

        <div className="pdp-shipping-fast-row">
          <span className="pdp-fast-2h-badge">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="1" y="3" width="15" height="13" />
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
              <circle cx="5.5" cy="18.5" r="2.5" />
              <circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
            <strong>2 Giờ</strong>
          </span>
          <span className="pdp-shipping-divider">|</span>
          <span className="pdp-shipping-area-text">
            Áp dụng một số khu vực tại <strong>Hồ Chí Minh</strong>
          </span>
        </div>

        <button
          type="button"
          className="pdp-shipping-location-btn"
          onClick={() =>
            onNotify?.("Đã mở tùy chọn chọn địa chỉ giao hàng nhận ưu đãi!")
          }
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
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>Chọn địa chỉ giao hàng để nhận ưu đãi</span>
        </button>
      </div>

      {/* Cụm 3 nút hành động: Trả góp 0% | MUA NGAY | Thêm vào giỏ */}
      <div className="pdp-buy-actions-row">
        <button
          type="button"
          className="pdp-btn-installment"
          onClick={() =>
            requireAuthOrRun(() =>
              onNotify?.("Đã chọn phương thức Trả góp 0% lãi suất!")
            )
          }
        >
          Trả góp 0%
        </button>

        <button
          type="button"
          className="pdp-btn-buy-now"
          onClick={handleBuyNow}
        >
          <strong>MUA NGAY</strong>
          <span>Giao nhanh từ 2 giờ hoặc nhận tại cửa hàng</span>
        </button>

        <button
          type="button"
          className="pdp-btn-add-cart"
          onClick={handleAddToCart}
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

      {/* Modal yêu cầu đăng nhập Smember */}
      {showAuthModal && (
        <div
          className="pdp-smember-modal-overlay"
          onClick={() => setShowAuthModal(false)}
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
              onClick={() => setShowAuthModal(false)}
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
                onClick={() => handleGoToAuth("/register")}
              >
                Đăng ký
              </button>
              <button
                type="button"
                className="pdp-smember-btn-login"
                onClick={() => handleGoToAuth("/login")}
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
