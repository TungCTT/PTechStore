import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import VoucherModal from "../../components/cart/VoucherModal/VoucherModal";
import { formatVND } from "../../components/category/categoryData";
import useAuth from "../../hooks/useAuth";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { fetchCart, setAppliedVoucher } from "../../redux/slices/cartSlice";
import { createAddress, getAddressesByUser } from "../../services/addressService";
import { createOrder } from "../../services/orderService";
import { createVnpayPayment } from "../../services/paymentService";
import { previewVoucherDiscount } from "../../services/voucherService";
import "./Checkout.css";

const PICKUP_PROVINCES = ["Hà Nội"];
const PICKUP_DISTRICTS = {
  "Hà Nội": ["Hà Đông"],
};
const PICKUP_STORES = {
  "Hà Đông": ["Trần Phú, Hà Đông, Hà Nội"],
};

const FREE_SHIP_THRESHOLD = 300000;
const STANDARD_SHIP_FEE = 30000;

export default function Checkout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showError, showSuccess } = useNotification();

  const items = useAppSelector((state) => state.cart?.items || []);
  const selectedMap = useAppSelector((state) => state.cart?.selectedMap || {});
  const appliedVoucher = useAppSelector(
    (state) => state.cart?.appliedVoucher || null
  );

  const selectedItems = useMemo(
    () => items.filter((item) => Boolean(selectedMap[String(item.variantId)])),
    [items, selectedMap]
  );

  const [voucherModalOpen, setVoucherModalOpen] = useState(false);

  // Customer info
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [email, setEmail] = useState("");
  const [editingCustomer, setEditingCustomer] = useState(false);

  // Delivery method: PICKUP | DELIVERY
  const [deliveryMethod, setDeliveryMethod] = useState("PICKUP");
  const [pickupProvince, setPickupProvince] = useState("Hà Nội");
  const [pickupDistrict, setPickupDistrict] = useState("Hà Đông");
  const [pickupStore, setPickupStore] = useState("Trần Phú, Hà Đông, Hà Nội");
  const [note, setNote] = useState("");

  // Saved addresses for DELIVERY
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newProvince, setNewProvince] = useState("");
  const [newDistrict, setNewDistrict] = useState("");
  const [newWard, setNewWard] = useState("");
  const [newDetailAddress, setNewDetailAddress] = useState("");
  const [saveNewAddress, setSaveNewAddress] = useState(true);

  // Payment method: COD | VNPAY
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (items.length === 0) {
      dispatch(fetchCart());
    }
  }, [dispatch, items.length]);

  useEffect(() => {
    if (!user) return;
    setRecipientName((prev) => prev || user.fullName || "");
    setRecipientPhone((prev) => prev || user.phone || "");
    setEmail((prev) => prev || user.email || "");
    if (!user.phone) {
      setEditingCustomer(true);
    }
  }, [user]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    getAddressesByUser(user.id)
      .then((list) => {
        if (!active) return;
        const safeList = Array.isArray(list) ? list : [];
        setAddresses(safeList);
        if (safeList.length > 0) {
          const defaultAddr = safeList.find((a) => a.default) || safeList[0];
          setSelectedAddressId(defaultAddr.id);
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      })
      .catch(() => {
        if (active) {
          setAddresses([]);
          setUseNewAddress(true);
        }
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (deliveryMethod !== "DELIVERY" || useNewAddress || !selectedAddressId) return;
    const chosen = addresses.find((a) => a.id === selectedAddressId);
    if (!chosen) return;
    if (chosen.recipientName) {
      setRecipientName(chosen.recipientName);
    }
    if (chosen.phone) {
      setRecipientPhone(chosen.phone);
    }
  }, [deliveryMethod, useNewAddress, selectedAddressId, addresses]);

  const summary = useMemo(() => {
    let totalQty = 0;
    let totalOriginal = 0;
    let totalAfterPromo = 0;

    selectedItems.forEach((item) => {
      const qty = Number(item.quantity) || 1;
      const unit = Number(item.unitPrice) || 0;
      const orig = Math.max(Number(item.originalPrice) || unit, unit);
      totalQty += qty;
      totalOriginal += orig * qty;
      totalAfterPromo += unit * qty;
    });

    const directDiscount = Math.max(0, totalOriginal - totalAfterPromo);
    return {
      totalQty,
      totalOriginal,
      totalAfterPromo,
      directDiscount,
    };
  }, [selectedItems]);

  useEffect(() => {
    if (!appliedVoucher) return undefined;
    if (summary.totalAfterPromo <= 0) {
      dispatch(setAppliedVoucher(null));
      return undefined;
    }
    if (appliedVoucher.itemsSubtotal === summary.totalAfterPromo) {
      return undefined;
    }

    let active = true;
    previewVoucherDiscount({
      code: appliedVoucher.code,
      subtotal: summary.totalAfterPromo,
    })
      .then((result) => {
        if (!active) return;
        dispatch(
          setAppliedVoucher({
            voucherId: result.voucherId,
            code: result.code || appliedVoucher.code,
            itemsSubtotal: summary.totalAfterPromo,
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
  }, [appliedVoucher, summary.totalAfterPromo, dispatch, showError]);

  const voucherDiscount = appliedVoucher
    ? Math.min(Number(appliedVoucher.discountAmount) || 0, summary.totalAfterPromo)
    : 0;

  const shippingFee =
    deliveryMethod === "PICKUP" || summary.totalAfterPromo >= FREE_SHIP_THRESHOLD
      ? 0
      : STANDARD_SHIP_FEE;

  const finalTotal = Math.max(0, summary.totalAfterPromo - voucherDiscount + shippingFee);
  const totalSaved = summary.directDiscount + voucherDiscount;

  const handleConfirmVoucher = (voucherResult) => {
    if (!voucherResult) {
      dispatch(setAppliedVoucher(null));
      return;
    }
    dispatch(
      setAppliedVoucher({
        ...voucherResult,
        itemsSubtotal: summary.totalAfterPromo,
      })
    );
    showSuccess(
      `Đã áp dụng mã ${voucherResult.code} (giảm ${formatVND(
        voucherResult.discountAmount
      )})!`
    );
  };

  const resolveShippingAddress = async () => {
    if (deliveryMethod === "PICKUP") {
      if (!pickupStore) {
        throw new Error("Vui lòng chọn cửa hàng nhận sản phẩm.");
      }
      return `Nhận tại cửa hàng: ${pickupStore}`;
    }

    if (!useNewAddress && selectedAddressId) {
      const chosen = addresses.find((a) => a.id === selectedAddressId);
      if (chosen) {
        return `${chosen.detailAddress}, ${chosen.ward}, ${chosen.district}, ${chosen.province}`;
      }
    }

    if (
      !newProvince.trim() ||
      !newDistrict.trim() ||
      !newWard.trim() ||
      !newDetailAddress.trim()
    ) {
      throw new Error("Vui lòng nhập đầy đủ địa chỉ giao hàng.");
    }

    if (saveNewAddress && user?.id) {
      try {
        await createAddress({
          userId: user.id,
          recipientName: recipientName.trim(),
          phone: recipientPhone.trim(),
          province: newProvince.trim(),
          district: newDistrict.trim(),
          ward: newWard.trim(),
          detailAddress: newDetailAddress.trim(),
          isDefault: addresses.length === 0,
        });
      } catch {
        // Không chặn tạo đơn nếu lưu sổ địa chỉ thất bại
      }
    }

    return `${newDetailAddress.trim()}, ${newWard.trim()}, ${newDistrict.trim()}, ${newProvince.trim()}`;
  };

  const handleSubmitOrder = async () => {
    if (selectedItems.length === 0 || submitting) return;

    const cleanName = recipientName.trim();
    const cleanPhone = recipientPhone.trim();

    if (!cleanName) {
      setEditingCustomer(true);
      showError("Vui lòng nhập họ tên người nhận.");
      return;
    }

    if (!/^\d{9,11}$/.test(cleanPhone)) {
      setEditingCustomer(true);
      showError("Số điện thoại phải gồm 9 đến 11 chữ số.");
      return;
    }

    setSubmitting(true);
    try {
      const shippingAddress = await resolveShippingAddress();

      const order = await createOrder({
        paymentMethod,
        recipientName: cleanName,
        recipientPhone: cleanPhone,
        shippingAddress,
        voucherCode: appliedVoucher?.code || undefined,
        shippingFee,
        note: note.trim() || undefined,
        items: selectedItems.map((item) => ({
          variantId: item.variantId,
          quantity: Number(item.quantity) || 1,
        })),
      });

      if (paymentMethod === "VNPAY") {
        const payResult = await createVnpayPayment({
          userId: user.id,
          orderId: order.id,
        });
        if (payResult?.paymentUrl) {
          setRedirecting(true);
          dispatch(setAppliedVoucher(null));
          window.location.href = payResult.paymentUrl;
          return;
        }
        throw new Error("Không tạo được liên kết thanh toán VNPAY.");
      }

      setRedirecting(true);
      dispatch(setAppliedVoucher(null));
      dispatch(fetchCart());

      navigate(`/thank-you?orderCode=${encodeURIComponent(order.orderCode)}`, {
        state: { order },
        replace: true,
      });
    } catch (err) {
      setRedirecting(false);
      setSubmitting(false);
      showError(err?.message || "Không thể đặt hàng, vui lòng thử lại.");
    }
  };

  if (selectedItems.length === 0 && !redirecting) {
    return (
      <div className="checkout-page">
        <div className="cart-topbar">
          <div className="container cart-topbar-inner">
            <div className="cart-breadcrumb">
              <Link to="/cart" className="cart-back-link">
                <span>‹</span>
                <strong>Quay lại giỏ hàng</strong>
              </Link>
              <span className="cart-breadcrumb-sep">/</span>
              <span className="cart-breadcrumb-current">Thông tin thanh toán</span>
            </div>
          </div>
        </div>

        <div className="container checkout-main">
          <div className="checkout-empty-card">
            <h2>Chưa có sản phẩm nào được chọn để thanh toán</h2>
            <p>Vui lòng quay lại giỏ hàng và chọn ít nhất một sản phẩm.</p>
            <Link to="/cart" className="checkout-empty-btn">
              Quay lại giỏ hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      {/* ---------- TOP BAR ---------- */}
      <div className="cart-topbar">
        <div className="container cart-topbar-inner">
          <div className="cart-breadcrumb">
            <Link to="/cart" className="cart-back-link">
              <span>‹</span>
              <strong>Quay lại giỏ hàng</strong>
            </Link>
            <span className="cart-breadcrumb-sep">/</span>
            <span className="cart-breadcrumb-current">Thông tin thanh toán</span>
          </div>

          <div className="cart-freeship-pill">
            <strong>Miễn phí vận chuyển</strong> với đơn hàng từ{" "}
            <strong>300.000đ</strong>
          </div>
        </div>
      </div>

      {/* ---------- MAIN 2-COLUMN CONTENT ---------- */}
      <div className="container checkout-main">
        <div className="checkout-grid">
          {/* ========== LEFT COLUMN ========== */}
          <div className="checkout-left">
            {/* 1. Danh sách sản phẩm */}
            <section className="checkout-card">
              <h2 className="checkout-card__title">Danh sách sản phẩm</h2>
              <div className="checkout-items">
                {selectedItems.map((item) => {
                  const displayTitle = `${item.productName}${
                    item.versionLabel ? ` ${item.versionLabel}` : ""
                  } | Chính hãng${item.colorName ? `-${item.colorName}` : ""}`;

                  return (
                    <div key={item.variantId} className="checkout-item-row">
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="checkout-item-thumb"
                      />
                      <div className="checkout-item-name">{displayTitle}</div>
                      <div className="checkout-item-right">
                        <span className="checkout-item-qty">
                          Số lượng: <strong>{item.quantity}</strong>
                        </span>
                        <div className="checkout-item-prices">
                          <strong className="checkout-item-price-now">
                            {formatVND(item.unitPrice)}
                          </strong>
                          {item.originalPrice > item.unitPrice && (
                            <span className="checkout-item-price-old">
                              {formatVND(item.originalPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 2. Thông tin khách hàng */}
            <section className="checkout-card">
              <div className="checkout-customer-grid">
                <div className="checkout-customer-left">
                  <div className="checkout-customer-head">
                    <h2 className="checkout-card__title">Thông tin khách hàng</h2>
                    <button
                      type="button"
                      className="checkout-inline-edit-btn"
                      onClick={() => setEditingCustomer((prev) => !prev)}
                    >
                      {editingCustomer ? "Xong" : "Thay đổi"}
                    </button>
                  </div>

                  {editingCustomer ? (
                    <div className="checkout-customer-inputs">
                      <div className="checkout-field">
                        <label htmlFor="checkout-recipient-name">Họ và tên</label>
                        <input
                          id="checkout-recipient-name"
                          type="text"
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder="Nhập họ tên người nhận"
                        />
                      </div>
                      <div className="checkout-field">
                        <label htmlFor="checkout-recipient-phone">Số điện thoại</label>
                        <input
                          id="checkout-recipient-phone"
                          type="tel"
                          value={recipientPhone}
                          onChange={(e) => setRecipientPhone(e.target.value)}
                          placeholder="Nhập số điện thoại (9-11 số)"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="checkout-customer-summary">
                      <div className="checkout-customer-name">
                        {recipientName || "Khách hàng PTechStore"}
                      </div>
                      <div className="checkout-customer-phone">
                        {recipientPhone || "Chưa có số điện thoại"}
                      </div>
                      <span className="checkout-tier-badge">
                        {user?.tierName || "Thành viên"}
                      </span>
                    </div>
                  )}
                </div>

                <div className="checkout-customer-right">
                  <div className="checkout-field">
                    <label htmlFor="checkout-email">Email</label>
                    <div className="checkout-input-clearable">
                      <input
                        id="checkout-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Nhập email"
                      />
                      {email && (
                        <button
                          type="button"
                          className="checkout-input-clear"
                          onClick={() => setEmail("")}
                          aria-label="Xóa email"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Chọn hình thức nhận hàng */}
            <section className="checkout-card">
              <div className="checkout-delivery-head">
                <h2 className="checkout-card__title">Chọn hình thức nhận hàng</h2>
                <div className="checkout-delivery-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={deliveryMethod === "PICKUP"}
                    className={`checkout-delivery-tab ${
                      deliveryMethod === "PICKUP" ? "is-active" : ""
                    }`}
                    onClick={() => setDeliveryMethod("PICKUP")}
                  >
                    Nhận tại cửa hàng
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={deliveryMethod === "DELIVERY"}
                    className={`checkout-delivery-tab ${
                      deliveryMethod === "DELIVERY" ? "is-active" : ""
                    }`}
                    onClick={() => setDeliveryMethod("DELIVERY")}
                  >
                    Giao hàng tận nơi
                  </button>
                </div>
              </div>

              {deliveryMethod === "PICKUP" ? (
                <div className="checkout-delivery-form">
                  <div className="checkout-two-fields">
                    <div className="checkout-field">
                      <label htmlFor="pickup-province">Tỉnh/Thành phố</label>
                      <select
                        id="pickup-province"
                        value={pickupProvince}
                        onChange={(e) => {
                          const nextProv = e.target.value;
                          setPickupProvince(nextProv);
                          const nextDist = PICKUP_DISTRICTS[nextProv]?.[0] || "";
                          setPickupDistrict(nextDist);
                          setPickupStore(PICKUP_STORES[nextDist]?.[0] || "");
                        }}
                      >
                        {PICKUP_PROVINCES.map((prov) => (
                          <option key={prov} value={prov}>
                            {prov}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="checkout-field">
                      <label htmlFor="pickup-district">Quận/Huyện</label>
                      <select
                        id="pickup-district"
                        value={pickupDistrict}
                        onChange={(e) => {
                          const nextDist = e.target.value;
                          setPickupDistrict(nextDist);
                          setPickupStore(PICKUP_STORES[nextDist]?.[0] || "");
                        }}
                      >
                        {(PICKUP_DISTRICTS[pickupProvince] || []).map((dist) => (
                          <option key={dist} value={dist}>
                            {dist}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="checkout-field">
                    <label htmlFor="pickup-store">Cửa hàng</label>
                    <select
                      id="pickup-store"
                      value={pickupStore}
                      onChange={(e) => setPickupStore(e.target.value)}
                    >
                      {(PICKUP_STORES[pickupDistrict] || []).map((store) => (
                        <option key={store} value={store}>
                          {store}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="checkout-delivery-form">
                  {addresses.length > 0 && (
                    <div className="checkout-address-list">
                      {addresses.map((addr) => {
                        const isSelected = !useNewAddress && selectedAddressId === addr.id;
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            className={`checkout-address-card ${
                              isSelected ? "is-active" : ""
                            }`}
                            onClick={() => {
                              setSelectedAddressId(addr.id);
                              setUseNewAddress(false);
                              if (addr.recipientName) {
                                setRecipientName(addr.recipientName);
                              }
                              if (addr.phone) {
                                setRecipientPhone(addr.phone);
                              }
                            }}
                          >
                            <div className="checkout-address-card__top">
                              <strong>
                                {addr.recipientName} - {addr.phone}
                              </strong>
                              {addr.default && (
                                <span className="checkout-address-default">
                                  Mặc định
                                </span>
                              )}
                            </div>
                            <p className="checkout-address-card__text">
                              {addr.detailAddress}, {addr.ward}, {addr.district},{" "}
                              {addr.province}
                            </p>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        className={`checkout-new-addr-toggle ${
                          useNewAddress ? "is-active" : ""
                        }`}
                        onClick={() => setUseNewAddress((prev) => !prev)}
                      >
                        {useNewAddress
                          ? "Sử dụng địa chỉ đã lưu"
                          : "+ Giao đến địa chỉ khác"}
                      </button>
                    </div>
                  )}

                  {(useNewAddress || addresses.length === 0) && (
                    <div className="checkout-new-address-fields">
                      <div className="checkout-two-fields">
                        <div className="checkout-field">
                          <label htmlFor="delivery-province">Tỉnh/Thành phố</label>
                          <input
                            id="delivery-province"
                            type="text"
                            value={newProvince}
                            onChange={(e) => setNewProvince(e.target.value)}
                            placeholder="VD: Hà Nội"
                          />
                        </div>
                        <div className="checkout-field">
                          <label htmlFor="delivery-district">Quận/Huyện</label>
                          <input
                            id="delivery-district"
                            type="text"
                            value={newDistrict}
                            onChange={(e) => setNewDistrict(e.target.value)}
                            placeholder="VD: Hà Đông"
                          />
                        </div>
                      </div>

                      <div className="checkout-two-fields">
                        <div className="checkout-field">
                          <label htmlFor="delivery-ward">Phường/Xã</label>
                          <input
                            id="delivery-ward"
                            type="text"
                            value={newWard}
                            onChange={(e) => setNewWard(e.target.value)}
                            placeholder="VD: Phường Mộ Lao"
                          />
                        </div>
                        <div className="checkout-field">
                          <label htmlFor="delivery-detail">Địa chỉ chi tiết</label>
                          <input
                            id="delivery-detail"
                            type="text"
                            value={newDetailAddress}
                            onChange={(e) => setNewDetailAddress(e.target.value)}
                            placeholder="Số nhà, tên đường..."
                          />
                        </div>
                      </div>

                      <label className="checkout-save-addr-check">
                        <input
                          type="checkbox"
                          checked={saveNewAddress}
                          onChange={(e) => setSaveNewAddress(e.target.checked)}
                        />
                        <span>Lưu địa chỉ này vào sổ địa chỉ của tôi</span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              <div className="checkout-field checkout-note-field">
                <label htmlFor="checkout-note">
                  Ghi chú <span>(nếu có)</span>
                </label>
                <input
                  id="checkout-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Nhập ghi chú"
                />
              </div>
            </section>
          </div>

          {/* ========== RIGHT COLUMN ========== */}
          <div className="checkout-right">
            {/* 1. Thông tin đơn hàng */}
            <div className="checkout-card checkout-summary-card">
              <h2 className="checkout-card__title">Thông tin đơn hàng</h2>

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

              <div className="cart-summary-rows">
                <div className="cart-summary-row">
                  <span>Số lượng sản phẩm</span>
                  <strong>{summary.totalQty}</strong>
                </div>
                <div className="cart-summary-row">
                  <span>Tổng tiền hàng</span>
                  <strong>{formatVND(summary.totalOriginal)}</strong>
                </div>
                {summary.directDiscount > 0 && (
                  <div className="cart-summary-row">
                    <span>Giảm giá trực tiếp</span>
                    <strong className="is-discount">
                      -{formatVND(summary.directDiscount)}
                    </strong>
                  </div>
                )}
                {voucherDiscount > 0 && (
                  <div className="cart-summary-row">
                    <span>Giảm giá mã khuyến mãi</span>
                    <strong className="is-discount">
                      -{formatVND(voucherDiscount)}
                    </strong>
                  </div>
                )}
                <div className="cart-summary-row cart-summary-row--bottom-border">
                  <span>Phí vận chuyển</span>
                  <strong>
                    {shippingFee === 0 ? "Miễn phí" : formatVND(shippingFee)}
                  </strong>
                </div>
              </div>

              <div className="checkout-total-block">
                <div className="cart-total-row">
                  <strong className="cart-total-heading">TỔNG TIỀN</strong>
                  <strong className="cart-total-value is-active">
                    {formatVND(finalTotal)}
                  </strong>
                </div>
                {totalSaved > 0 && (
                  <div className="checkout-saved-row">
                    <span>Bạn đã tiết kiệm được</span>
                    <strong className="is-discount">-{formatVND(totalSaved)}</strong>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Chọn phương thức thanh toán */}
            <div className="checkout-card checkout-payment-card">
              <h2 className="checkout-card__title">Chọn phương thức thanh toán</h2>

              <div className="checkout-payment-list">
                <label
                  className={`checkout-payment-option ${
                    paymentMethod === "COD" ? "is-selected" : ""
                  }`}
                >
                  <div className="checkout-payment-icon is-cod" aria-hidden="true">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  </div>
                  <div className="checkout-payment-info">
                    <strong>
                      {deliveryMethod === "PICKUP"
                        ? "Thanh toán tại cửa hàng"
                        : "Thanh toán khi nhận hàng (COD)"}
                    </strong>
                    <span>
                      {deliveryMethod === "PICKUP"
                        ? "PTechStore sẽ giữ sản phẩm và ưu đãi trong vòng 24 giờ kể từ thời điểm đặt hàng."
                        : "Kiểm tra ngoại quan kiện hàng trước khi thanh toán."}
                    </span>
                  </div>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                  />
                </label>

                <label
                  className={`checkout-payment-option ${
                    paymentMethod === "VNPAY" ? "is-selected" : ""
                  }`}
                >
                  <div className="checkout-payment-icon is-vnpay" aria-hidden="true">
                    VNPAY
                  </div>
                  <div className="checkout-payment-info">
                    <strong>VNPAY</strong>
                    <span>
                      Hỗ trợ VNPay-QR, thẻ ATM nội địa và thẻ Visa/MasterCard/JCB.
                    </span>
                  </div>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="VNPAY"
                    checked={paymentMethod === "VNPAY"}
                    onChange={() => setPaymentMethod("VNPAY")}
                  />
                </label>
              </div>

              <button
                type="button"
                className="checkout-submit-btn"
                onClick={handleSubmitOrder}
                disabled={submitting || redirecting}
              >
                {redirecting
                  ? paymentMethod === "VNPAY"
                    ? "ĐANG CHUYỂN HƯỚNG VNPAY..."
                    : "ĐANG HOÀN TẤT ĐƠN HÀNG..."
                  : submitting
                  ? "ĐANG XỬ LÝ..."
                  : "THANH TOÁN"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <VoucherModal
        open={voucherModalOpen}
        subtotal={summary.totalAfterPromo}
        appliedVoucher={appliedVoucher}
        onClose={() => setVoucherModalOpen(false)}
        onConfirm={handleConfirmVoucher}
      />
    </div>
  );
}
