import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { formatVND } from "../../components/category/categoryData";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  fetchCart,
  removeItemFromCart,
  updateCartItemQty,
} from "../../redux/slices/cartSlice";
import "./Cart.css";

const CART_BUNDLES = [
  {
    id: "cb-1",
    title: "S-Buyback cam kết giá thu 15 tháng",
    price: 1000000,
    oldPrice: 1400000,
    image:
      "https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "cb-2",
    title: "Vòng đeo tay thông minh Huawei Band 11 Pro khung kim loại",
    price: 1290000,
    oldPrice: 1790000,
    image:
      "https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "cb-3",
    title: "Đồng hồ thông minh Huawei Watch Fit 5 Pro",
    price: 4490000,
    oldPrice: 5490000,
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=160&q=80",
  },
  {
    id: "cb-4",
    title: "Tai nghe TWS Huawei Freebuds Neo",
    price: 1990000,
    oldPrice: 2990000,
    image:
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=160&q=80",
  },
];

export default function Cart() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const { showSuccess } = useNotification();
  const items = useAppSelector((state) => state.cart?.items || []);

  // Nếu người dùng ấn "MUA NGAY" từ trang chi tiết sản phẩm -> location.state.autoSelectVariantId có giá trị -> tự động tích sẵn sản phẩm đó.
  // Nếu người dùng ấn vào nút "Giỏ hàng" trên Header -> không tích sản phẩm nào cả.
  const [selectedMap, setSelectedMap] = useState(() => {
    const autoId = location.state?.autoSelectVariantId;
    return autoId ? { [String(autoId)]: true } : {};
  });

  useEffect(() => {
    dispatch(fetchCart());
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [dispatch]);

  useEffect(() => {
    const autoId = location.state?.autoSelectVariantId;
    if (autoId) {
      setSelectedMap({ [String(autoId)]: true });
    } else {
      setSelectedMap({});
    }
  }, [location.key, location.state?.autoSelectVariantId]);

  const allSelected =
    items.length > 0 &&
    items.every((item) => Boolean(selectedMap[String(item.variantId)]));

  const selectedItems = useMemo(
    () => items.filter((item) => Boolean(selectedMap[String(item.variantId)])),
    [items, selectedMap]
  );

  const hasSelection = selectedItems.length > 0;

  const summary = useMemo(() => {
    let totalQty = 0;
    let totalOriginal = 0;
    let totalFinal = 0;

    selectedItems.forEach((item) => {
      const qty = Number(item.quantity) || 1;
      const unit = Number(item.unitPrice) || 0;
      const orig =
        Number(item.originalPrice) > unit ? Number(item.originalPrice) : unit;
      totalQty += qty;
      totalOriginal += orig * qty;
      totalFinal += unit * qty;
    });

    const totalDiscount = Math.max(0, totalOriginal - totalFinal);
    return {
      totalQty,
      totalOriginal,
      totalDiscount,
      totalFinal,
    };
  }, [selectedItems]);

  const handleToggleAll = () => {
    if (allSelected) {
      setSelectedMap({});
    } else {
      const next = {};
      items.forEach((it) => {
        next[String(it.variantId)] = true;
      });
      setSelectedMap(next);
    }
  };

  const handleToggleItem = (variantId) => {
    const key = String(variantId);
    setSelectedMap((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleDecreaseOrRemove = (item) => {
    const currentQty = Number(item.quantity) || 1;
    if (currentQty <= 1) {
      dispatch(removeItemFromCart(item));
      setSelectedMap((prev) => {
        const copy = { ...prev };
        delete copy[String(item.variantId)];
        return copy;
      });
      showSuccess("Đã xóa sản phẩm khỏi giỏ hàng!");
    } else {
      dispatch(updateCartItemQty({ item, quantity: currentQty - 1 }));
    }
  };

  const handleIncrease = (item) => {
    const currentQty = Number(item.quantity) || 1;
    dispatch(updateCartItemQty({ item, quantity: currentQty + 1 }));
  };

  const handleCheckout = () => {
    if (!hasSelection) return;
    showSuccess(
      `Đặt hàng thành công ${summary.totalQty} sản phẩm - Tổng thanh toán ${formatVND(
        summary.totalFinal
      )}!`
    );
  };

  return (
    <div className="cart-page">
      {/* ---------- TOP BAR ---------- */}
      <div className="cart-topbar">
        <div className="container cart-topbar-inner">
          <div className="cart-breadcrumb">
            <Link to="/" className="cart-back-link">
              <span>‹</span>
              <strong>Tiếp tục mua sắm</strong>
            </Link>
            <span className="cart-breadcrumb-sep">/</span>
            <span className="cart-breadcrumb-current">Giỏ hàng của bạn</span>
          </div>

          <div className="cart-freeship-pill">
            <strong>Miễn phí vận chuyển</strong> với đơn hàng từ{" "}
            <strong>300.000đ</strong>
          </div>
        </div>
      </div>

      {/* ---------- MAIN 2-COLUMN CONTENT ---------- */}
      <div className="container cart-main">
        {items.length === 0 ? (
          <div className="cart-empty-box">
            <div className="cart-empty-icon">🛒</div>
            <h2>Giỏ hàng của bạn đang trống</h2>
            <p>Hãy chọn thêm sản phẩm yêu thích để mua sắm nhé!</p>
            <Link to="/" className="cart-empty-btn">
              Tiếp tục mua sắm
            </Link>
          </div>
        ) : (
          <div className="cart-grid">
            {/* ========== LEFT COLUMN: ITEM LIST ========== */}
            <div className="cart-left">
              {/* Select All Bar */}
              <div className="cart-select-all-card">
                <label className="cart-checkbox-label">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={handleToggleAll}
                  />
                  <span>Tất cả ({items.length})</span>
                </label>

                <button
                  type="button"
                  className="cart-quick-buy-pill"
                  onClick={() => {
                    if (!hasSelection) {
                      handleToggleAll();
                    } else {
                      handleCheckout();
                    }
                  }}
                >
                  Mua ngay
                </button>
              </div>

              {/* Cart Items */}
              {items.map((item) => {
                const isChecked = Boolean(selectedMap[String(item.variantId)]);
                const displayTitle = `${item.productName}${
                  item.versionLabel ? ` ${item.versionLabel}` : ""
                } | Chính hãng${item.colorName ? `-${item.colorName}` : ""}`;
                const tradeInPrice = Math.max(
                  1000000,
                  (Number(item.unitPrice) || 0) - 2000000
                );

                return (
                  <div key={item.variantId} className="cart-item-card">
                    {/* Top Row: Checkbox + Image + Title + Price + Qty */}
                    <div className="cart-item-top">
                      <label className="cart-item-check">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleItem(item.variantId)}
                        />
                      </label>

                      <Link
                        to={
                          item.productId
                            ? `/products/${item.productId}`
                            : "/product-detail"
                        }
                        className="cart-item-thumb"
                      >
                        <img src={item.imageUrl} alt={item.productName} />
                      </Link>

                      <div className="cart-item-main-info">
                        <Link
                          to={
                            item.productId
                              ? `/products/${item.productId}`
                              : "/product-detail"
                          }
                          className="cart-item-title"
                        >
                          {displayTitle}
                        </Link>

                        <div className="cart-item-right-controls">
                          <div className="cart-item-prices">
                            <strong className="cart-item-price-now">
                              {formatVND(item.unitPrice)}
                            </strong>
                            {item.originalPrice > item.unitPrice && (
                              <span className="cart-item-price-old">
                                {formatVND(item.originalPrice)}
                              </span>
                            )}
                          </div>

                          <div className="cart-qty-control">
                            <button
                              type="button"
                              className="cart-qty-btn"
                              onClick={() => handleDecreaseOrRemove(item)}
                              aria-label="Giảm hoặc xóa"
                            >
                              {item.quantity <= 1 ? (
                                <svg
                                  width="14"
                                  height="14"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <polyline points="3 6 5 6 21 6" />
                                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
                              ) : (
                                "−"
                              )}
                            </button>
                            <span className="cart-qty-val">{item.quantity}</span>
                            <button
                              type="button"
                              className="cart-qty-btn"
                              onClick={() => handleIncrease(item)}
                              aria-label="Tăng số lượng"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Indented Extra Perks & Bundles inside Cart Item Card */}
                    <div className="cart-item-extras">
                      {/* Thu cũ lên đời */}
                      <div className="cart-extra-bar">
                        <div className="cart-extra-bar-left">
                          <span className="cart-extra-icon-red">↑</span>
                          <span>
                            Thu cũ lên đời chỉ từ{" "}
                            <strong>{formatVND(tradeInPrice)}</strong>
                          </span>
                        </div>
                        <span className="cart-extra-arrow">›</span>
                      </div>

                      {/* Khuyến mãi đi kèm */}
                      <div className="cart-item-promo-box">
                        <div className="cart-item-promo-head">
                          <span className="cart-promo-gift">🎁</span>
                          <strong>Khuyến mãi đi kèm</strong>
                        </div>
                        <ul className="cart-item-promo-list">
                          <li>
                            <span className="cart-promo-dot" />
                            <span>
                              Ưu đãi mua kèm Gói cam kết giá thu S-Buy Back với
                              giá chỉ từ 1TR (giá gốc chỉ từ 1.4TR)
                            </span>
                          </li>
                          <li>
                            <span className="cart-promo-dot" />
                            <span>
                              Nhận Voucher 500K - mua ngay Robot hút bụi lau
                              nhà, Tivi, Tủ lạnh, Máy giặt (Voucher phát ngay về
                              tin nhắn sau khi mua điện thoại, laptop)
                            </span>
                          </li>
                          <li>
                            <span className="cart-promo-dot" />
                            <span>
                              Trả góp 0% lãi suất, tối đa 9 tháng, trả trước từ
                              10% qua CTTC hoặc 0đ qua thẻ tín dụng
                            </span>
                          </li>
                        </ul>
                        <button
                          type="button"
                          className="cart-promo-more-btn"
                          onClick={() =>
                            showSuccess("Đã hiển thị đầy đủ khuyến mãi đi kèm!")
                          }
                        >
                          Xem thêm
                        </button>
                      </div>

                      {/* Bảo hành mở rộng */}
                      <div className="cart-extra-bar">
                        <div className="cart-extra-bar-left">
                          <span className="cart-extra-icon-shield">🛡</span>
                          <span>Bảo vệ toàn diện với Bảo hành mở rộng</span>
                        </div>
                        <span className="cart-extra-arrow">›</span>
                      </div>

                      {/* Mua kèm tiết kiệm hơn */}
                      <div className="cart-bundles-box">
                        <div className="cart-bundles-head">
                          <div className="cart-bundles-head-left">
                            <span className="cart-bundles-bag">🛍</span>
                            <strong>Mua kèm tiết kiệm hơn</strong>
                          </div>
                          <a href="#bundles" className="cart-bundles-viewall">
                            Xem tất cả ›
                          </a>
                        </div>

                        <div className="cart-bundles-grid">
                          {CART_BUNDLES.map((b) => (
                            <div key={b.id} className="cart-bundle-card">
                              <img src={b.image} alt={b.title} />
                              <div className="cart-bundle-info">
                                <p className="cart-bundle-name">{b.title}</p>
                                <div className="cart-bundle-bottom">
                                  <div className="cart-bundle-prices">
                                    <strong>{formatVND(b.price)}</strong>
                                    <span>{formatVND(b.oldPrice)}</span>
                                  </div>
                                  <button
                                    type="button"
                                    className="cart-bundle-add-btn"
                                    onClick={() =>
                                      showSuccess(
                                        `Đã chọn mua kèm: ${b.title}`
                                      )
                                    }
                                  >
                                    Chọn mua
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ========== RIGHT COLUMN: ORDER SUMMARY ========== */}
            <div className="cart-right">
              <div className="cart-summary-card">
                <h3 className="cart-summary-title">Thông tin đơn hàng</h3>

                {/* Áp dụng mã giảm giá */}
                <div className="cart-voucher-bar">
                  <div className="cart-voucher-left">
                    <span className="cart-voucher-icon">🎟</span>
                    <span>Áp dụng mã giảm giá</span>
                  </div>
                  <button
                    type="button"
                    className="cart-voucher-btn"
                    onClick={() =>
                      showSuccess("Đã mở danh sách mã giảm giá PTechStore!")
                    }
                  >
                    Chọn
                  </button>
                </div>

                {/* Các dòng thống kê */}
                <div className="cart-summary-rows">
                  <div className="cart-summary-row">
                    <span>Số lượng sản phẩm</span>
                    <strong>{hasSelection ? summary.totalQty : "-"}</strong>
                  </div>
                  <div className="cart-summary-row">
                    <span>Tổng tiền hàng</span>
                    <strong>
                      {hasSelection ? formatVND(summary.totalOriginal) : "-"}
                    </strong>
                  </div>
                  <div className="cart-summary-row cart-summary-row--divider">
                    <span>Giảm giá trực tiếp</span>
                    <strong className={hasSelection ? "is-discount" : ""}>
                      {hasSelection
                        ? summary.totalDiscount > 0
                          ? `-${formatVND(summary.totalDiscount)}`
                          : "0đ"
                        : "-"}
                    </strong>
                  </div>
                </div>

                {/* Tổng tiền */}
                <div className="cart-total-row">
                  <div className="cart-total-label">
                    <strong>TỔNG TIỀN</strong>
                    <span>(Đã bao gồm VAT và được làm tròn)</span>
                  </div>
                  <strong
                    className={`cart-total-value ${
                      hasSelection ? "is-active" : ""
                    }`}
                  >
                    {hasSelection ? formatVND(summary.totalFinal) : "-"}
                  </strong>
                </div>

                {/* Nút MUA NGAY: chỉ sáng lên và bấm được khi có ít nhất 1 sản phẩm được tích */}
                <button
                  type="button"
                  disabled={!hasSelection}
                  className={`cart-checkout-btn ${
                    hasSelection ? "is-active" : "is-disabled"
                  }`}
                  onClick={handleCheckout}
                >
                  <strong>MUA NGAY</strong>
                  <span>Giao nhanh từ 2 giờ hoặc nhận tại cửa hàng</span>
                </button>
              </div>

              {/* QR App Box */}
              <div className="cart-qr-card">
                <div className="cart-qr-box" aria-hidden="true">
                  <svg viewBox="0 0 80 80" width="66" height="66">
                    <rect width="80" height="80" fill="#ffffff" />
                    <rect x="4" y="4" width="22" height="22" fill="none" stroke="#0f172a" strokeWidth="4" />
                    <rect x="10" y="10" width="10" height="10" fill="#0f172a" />
                    <rect x="54" y="4" width="22" height="22" fill="none" stroke="#0f172a" strokeWidth="4" />
                    <rect x="60" y="10" width="10" height="10" fill="#0f172a" />
                    <rect x="4" y="54" width="22" height="22" fill="none" stroke="#0f172a" strokeWidth="4" />
                    <rect x="10" y="60" width="10" height="10" fill="#0f172a" />
                    <rect x="32" y="8" width="6" height="6" fill="#0f172a" />
                    <rect x="42" y="14" width="6" height="12" fill="#0f172a" />
                    <rect x="8" y="34" width="14" height="6" fill="#0f172a" />
                    <rect x="52" y="34" width="10" height="6" fill="#0f172a" />
                    <rect x="66" y="42" width="10" height="10" fill="#0f172a" />
                    <rect x="34" y="56" width="12" height="6" fill="#0f172a" />
                    <rect x="52" y="54" width="8" height="18" fill="#0f172a" />
                    <rect x="64" y="64" width="12" height="12" fill="#0f172a" />
                    <rect x="31" y="31" width="18" height="18" rx="3" fill="#d70018" />
                    <text x="40" y="44" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800">
                      S
                    </text>
                  </svg>
                </div>
                <p>
                  Đăng nhập qua ứng dụng PTechStore để tận hưởng thêm nhiều ưu
                  đãi
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

