import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import VoucherModal from "../../components/cart/VoucherModal/VoucherModal";
import { formatVND } from "../../components/category/categoryData";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  ensureVariantSelected,
  fetchCart,
  removeItemFromCart,
  setAppliedVoucher,
  setSelectAllItems,
  toggleSelectItem,
  updateCartItemQty,
} from "../../redux/slices/cartSlice";
import { previewVoucherDiscount } from "../../services/voucherService";
import "./Cart.css";

export default function Cart() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { showSuccess, showError } = useNotification();
  const items = useAppSelector((state) => state.cart?.items || []);
  const selectedMap = useAppSelector((state) => state.cart?.selectedMap || {});
  const appliedVoucher = useAppSelector(
    (state) => state.cart?.appliedVoucher || null
  );
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchCart());
    window.scrollTo(0, 0);
  }, [dispatch]);

  useEffect(() => {
    const autoId = location.state?.autoSelectVariantId;
    if (autoId) {
      dispatch(ensureVariantSelected(autoId));
    }
  }, [location.key, location.state?.autoSelectVariantId, dispatch]);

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
    let totalFinal = 0;

    selectedItems.forEach((item) => {
      const qty = Number(item.quantity) || 1;
      const unit = Number(item.unitPrice) || 0;
      totalQty += qty;
      totalFinal += unit * qty;
    });

    return {
      totalQty,
      totalFinal,
    };
  }, [selectedItems]);

  useEffect(() => {
    if (!appliedVoucher) return undefined;
    if (summary.totalFinal <= 0) {
      dispatch(setAppliedVoucher(null));
      return undefined;
    }
    if (appliedVoucher.itemsSubtotal === summary.totalFinal) {
      return undefined;
    }

    let active = true;
    previewVoucherDiscount({
      code: appliedVoucher.code,
      subtotal: summary.totalFinal,
    })
      .then((result) => {
        if (!active) return;
        dispatch(
          setAppliedVoucher({
            voucherId: result.voucherId,
            code: result.code || appliedVoucher.code,
            itemsSubtotal: summary.totalFinal,
            discountAmount: Number(result.discountAmount) || 0,
            finalSubtotal: Number(result.finalSubtotal) || 0,
          })
        );
      })
      .catch((err) => {
        if (!active) return;
        dispatch(setAppliedVoucher(null));
        showError(
          err?.message || "Mã khuyến mãi không còn đủ điều kiện áp dụng."
        );
      });

    return () => {
      active = false;
    };
  }, [appliedVoucher, summary.totalFinal, showError, dispatch]);

  const voucherDiscount =
    hasSelection && appliedVoucher
      ? Math.min(Number(appliedVoucher.discountAmount) || 0, summary.totalFinal)
      : 0;
  const finalTotal = Math.max(0, summary.totalFinal - voucherDiscount);

  const handleToggleAll = () => {
    dispatch(setSelectAllItems(!allSelected));
  };

  const handleToggleItem = (variantId) => {
    dispatch(toggleSelectItem(variantId));
  };

  const handleDecreaseOrRemove = async (item) => {
    const currentQty = Number(item.quantity) || 1;
    try {
      if (currentQty <= 1) {
        await dispatch(removeItemFromCart(item)).unwrap();
        showSuccess("Đã xóa sản phẩm khỏi giỏ hàng!");
      } else {
        await dispatch(
          updateCartItemQty({ item, quantity: currentQty - 1 })
        ).unwrap();
      }
    } catch (err) {
      showError(err?.message || "Không thể cập nhật số lượng sản phẩm.");
    }
  };

  const handleIncrease = async (item) => {
    const currentQty = Number(item.quantity) || 1;
    try {
      await dispatch(
        updateCartItemQty({ item, quantity: currentQty + 1 })
      ).unwrap();
    } catch (err) {
      showError(err?.message || "Không thể tăng số lượng sản phẩm.");
    }
  };

  const handleConfirmVoucher = (voucherResult) => {
    if (!voucherResult) {
      dispatch(setAppliedVoucher(null));
      return;
    }
    dispatch(
      setAppliedVoucher({
        ...voucherResult,
        itemsSubtotal: summary.totalFinal,
      })
    );
    showSuccess(
      `Đã áp dụng mã ${voucherResult.code} (giảm ${formatVND(
        voucherResult.discountAmount
      )})!`
    );
  };

  const handleCheckout = () => {
    if (!hasSelection) return;
    navigate("/checkout");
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
                const displayTitle = `${item.productName}${item.versionLabel ? ` ${item.versionLabel}` : ""
                  } | Chính hãng${item.colorName ? `-${item.colorName}` : ""}`;

                return (
                  <div key={item.variantId} className="cart-item-card">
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
                    <span className="cart-voucher-icon" aria-hidden="true">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M21 5H3a1 1 0 0 0-1 1v4a2 2 0 0 1 0 4v4a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-4a2 2 0 0 1 0-4V6a1 1 0 0 0-1-1ZM9 15H7v-2h2v2Zm0-4H7V9h2v2Zm8 2h-6v-2h6v2Z" />
                      </svg>
                    </span>
                    {appliedVoucher ? (
                      <span className="cart-voucher-applied">
                        <strong>{appliedVoucher.code}</strong>
                        <button
                          type="button"
                          className="cart-voucher-clear"
                          onClick={() => dispatch(setAppliedVoucher(null))}
                          aria-label="Bỏ mã giảm giá"
                        >
                          ✕
                        </button>
                      </span>
                    ) : (
                      <span>Áp dụng mã giảm giá</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="cart-voucher-btn"
                    onClick={() => setVoucherModalOpen(true)}
                  >
                    {appliedVoucher ? "Đổi" : "Chọn"}
                  </button>
                </div>

                {/* Các dòng thống kê */}
                <div className="cart-summary-rows">
                  <div className="cart-summary-row">
                    <span>Số lượng sản phẩm</span>
                    <strong>{hasSelection ? summary.totalQty : "-"}</strong>
                  </div>
                  <div
                    className={`cart-summary-row ${
                      voucherDiscount === 0
                        ? "cart-summary-row--bottom-border"
                        : ""
                    }`}
                  >
                    <span>Tổng tiền hàng</span>
                    <strong>
                      {hasSelection ? formatVND(summary.totalFinal) : "-"}
                    </strong>
                  </div>
                  {voucherDiscount > 0 && (
                    <div className="cart-summary-row cart-summary-row--bottom-border">
                      <span>Giảm giá mã khuyến mãi</span>
                      <strong className="is-discount">
                        -{formatVND(voucherDiscount)}
                      </strong>
                    </div>
                  )}
                </div>

                {/* Tổng tiền */}
                <div className="cart-total-block">
                  <div className="cart-total-row">
                    <strong className="cart-total-heading">TỔNG TIỀN</strong>
                    <strong
                      className={`cart-total-value ${hasSelection ? "is-active" : ""
                        }`}
                    >
                      {hasSelection ? formatVND(finalTotal) : "-"}
                    </strong>
                  </div>
                  <span className="cart-total-vat-note">
                    (Đã bao gồm VAT và được làm tròn)
                  </span>
                </div>

                {/* Nút MUA NGAY: chỉ sáng lên và bấm được khi có ít nhất 1 sản phẩm được tích */}
                <button
                  type="button"
                  disabled={!hasSelection}
                  className={`cart-checkout-btn ${hasSelection ? "is-active" : "is-disabled"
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
                      P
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

      <VoucherModal
        open={voucherModalOpen}
        subtotal={summary.totalFinal}
        appliedVoucher={appliedVoucher}
        onClose={() => setVoucherModalOpen(false)}
        onConfirm={handleConfirmVoucher}
      />
    </div>
  );
}