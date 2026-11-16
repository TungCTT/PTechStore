import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../../redux/hooks";
import { addItemToCart } from "../../../redux/slices/cartSlice";
import "./ProductPreOrderForm.css";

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

  const handleAddToCart = async () => {
    await dispatch(
      addItemToCart({
        product,
        variant: selectedVariant,
        selectedVersion,
        selectedColor,
        price: currentPrice,
        quantity: 1,
      })
    );
    onNotify?.("Đã thêm sản phẩm vào giỏ hàng!");
  };

  const handleBuyNow = async () => {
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

    const targetVariantId =
      result?.addedVariantId ||
      selectedVariant?.id ||
      `${product?.id || "prod"}-${selectedVersion || "std"}-${selectedColor || "std"}`;

    navigate("/cart", {
      state: { autoSelectVariantId: String(targetVariantId) },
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
            onNotify?.("Đã chọn phương thức Trả góp 0% lãi suất!")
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
    </div>
  );
}
