import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatVND } from "../../category/categoryData";
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  SHIPMENT_STATUS_LABELS,
  formatCarrierLabel,
  formatDateTimeVN,
  parseLocalDateBoundary,
  toLocalDateInputValue,
} from "../accountHelpers";

const FILTER_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ xác nhận" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "SHIPPED", label: "Đang giao" },
  { key: "DELIVERED", label: "Đã giao" },
  { key: "CANCELLED", label: "Đã hủy" },
];

const DATE_PRESETS = [
  { key: "7d", label: "7 ngày" },
  { key: "30d", label: "30 ngày" },
  { key: "this_month", label: "Tháng này" },
];

export default function AccountOrdersSection({
  orders = [],
  loading = false,
  onCancelOrder,
  onRetryVnpay,
}) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [activePreset, setActivePreset] = useState("");
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState(null);

  const hasDateFilter = Boolean(fromDate || toDate);
  const hasAnyFilter = statusFilter !== "ALL" || hasDateFilter;

  const filteredOrders = useMemo(() => {
    const fromTs = parseLocalDateBoundary(fromDate, false);
    const toTs = parseLocalDateBoundary(toDate, true);

    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.status !== statusFilter) {
        return false;
      }
      if (fromTs !== null || toTs !== null) {
        const orderTs = order.createdAt ? new Date(order.createdAt).getTime() : NaN;
        if (Number.isNaN(orderTs)) return false;
        if (fromTs !== null && orderTs < fromTs) return false;
        if (toTs !== null && orderTs > toTs) return false;
      }
      return true;
    });
  }, [orders, statusFilter, fromDate, toDate]);

  const handleApplyPreset = (presetKey) => {
    if (activePreset === presetKey) {
      setFromDate("");
      setToDate("");
      setActivePreset("");
      return;
    }

    const today = new Date();
    const toStr = toLocalDateInputValue(today);
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    if (presetKey === "7d") {
      start.setDate(start.getDate() - 6);
    } else if (presetKey === "30d") {
      start.setDate(start.getDate() - 29);
    } else if (presetKey === "this_month") {
      start.setDate(1);
    }

    setFromDate(toLocalDateInputValue(start));
    setToDate(toStr);
    setActivePreset(presetKey);
  };

  const handleClearDateFilter = () => {
    setFromDate("");
    setToDate("");
    setActivePreset("");
  };

  const handleClearAllFilters = () => {
    setStatusFilter("ALL");
    handleClearDateFilter();
  };

  const handleConfirmCancel = async (orderId) => {
    setBusyOrderId(orderId);
    try {
      await onCancelOrder?.(orderId);
      setConfirmCancelId(null);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handlePayNow = async (orderId) => {
    setBusyOrderId(orderId);
    try {
      await onRetryVnpay?.(orderId);
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="acc-section-card">
      <div className="acc-section-head">
        <h2>Lịch sử mua hàng</h2>
        <span className="acc-section-count">
          {hasAnyFilter
            ? `${filteredOrders.length} / ${orders.length} đơn hàng`
            : `${orders.length} đơn hàng`}
        </span>
      </div>

      <div className="acc-filter-pills" role="tablist" aria-label="Lọc trạng thái đơn hàng">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.key}
            className={`acc-filter-pill ${statusFilter === tab.key ? "is-active" : ""}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="acc-date-filter-bar">
        <div className="acc-date-filter-group">
          <span className="acc-date-label">Thời gian mua:</span>
          <input
            type="date"
            aria-label="Từ ngày"
            className="acc-date-input"
            value={fromDate}
            max={toDate || undefined}
            onChange={(e) => {
              setFromDate(e.target.value);
              setActivePreset("");
            }}
          />
          <span className="acc-date-sep">–</span>
          <input
            type="date"
            aria-label="Đến ngày"
            className="acc-date-input"
            value={toDate}
            min={fromDate || undefined}
            onChange={(e) => {
              setToDate(e.target.value);
              setActivePreset("");
            }}
          />
        </div>

        <div className="acc-date-presets">
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              className={`acc-date-preset ${
                activePreset === preset.key ? "is-active" : ""
              }`}
              onClick={() => handleApplyPreset(preset.key)}
            >
              {preset.label}
            </button>
          ))}
          {hasDateFilter && (
            <button
              type="button"
              className="acc-date-clear-btn"
              onClick={handleClearDateFilter}
            >
              Xóa lọc
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="acc-empty-box">Đang tải danh sách đơn hàng...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="acc-empty-box">
          <p>
            {hasAnyFilter
              ? "Không có đơn hàng nào phù hợp bộ lọc hiện tại."
              : "Bạn chưa có đơn hàng nào."}
          </p>
          <div className="acc-empty-actions">
            {hasAnyFilter && (
              <button
                type="button"
                className="acc-btn acc-btn--ghost"
                onClick={handleClearAllFilters}
              >
                Xóa bộ lọc
              </button>
            )}
            <Link to="/" className="acc-link-cta">
              Mua sắm ngay
            </Link>
          </div>
        </div>
      ) : (
        <div className="acc-orders-list">
          {filteredOrders.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status] || {
              label: order.status,
              className: "acc-badge--muted",
            };
            const payStatusMeta = PAYMENT_STATUS_META[order.paymentStatus] || {
              label: order.paymentStatus,
              className: "acc-badge--muted",
            };
            const canCancel = order.status === "PENDING";
            const canRetryVnpay =
              order.status === "PENDING" &&
              order.paymentMethod === "VNPAY" &&
              order.paymentStatus === "PENDING";
            const isBusy = busyOrderId === order.id;

            return (
              <article key={order.id} className="acc-order-card">
                <div className="acc-order-head">
                  <div className="acc-order-meta">
                    <strong className="acc-order-code">#{order.orderCode}</strong>
                    <span className="acc-order-date">
                      {formatDateTimeVN(order.createdAt)}
                    </span>
                  </div>
                  <div className="acc-order-badges">
                    <span className={`acc-badge ${statusMeta.className}`}>
                      {statusMeta.label}
                    </span>
                    <span className={`acc-badge ${payStatusMeta.className}`}>
                      {payStatusMeta.label}
                    </span>
                  </div>
                </div>

                <div className="acc-order-items">
                  {(order.items || []).map((item) => (
                    <div key={item.id || item.variantId} className="acc-order-item">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.itemName}
                          className="acc-order-item-img"
                        />
                      ) : (
                        <div className="acc-order-item-img acc-order-item-img--placeholder" />
                      )}
                      <div className="acc-order-item-info">
                        <strong>{item.itemName}</strong>
                        <span>
                          Số lượng: {item.quantity} × {formatVND(item.unitPrice)}
                        </span>
                      </div>
                      <strong className="acc-order-item-sub">
                        {formatVND(item.subtotal)}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="acc-order-foot">
                  <div className="acc-order-shipping">
                    <span>
                      <strong>Người nhận:</strong> {order.recipientName} ({order.recipientPhone})
                    </span>
                    <span>
                      <strong>Địa chỉ:</strong> {order.shippingAddress}
                    </span>
                    <span>
                      <strong>Thanh toán:</strong>{" "}
                      {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
                      {order.voucherCode ? ` · Mã: ${order.voucherCode}` : ""}
                    </span>
                    {(order.carrier || order.trackingCode || order.shipmentStatus) && (
                      <span>
                        <strong>Vận chuyển:</strong>{" "}
                        {formatCarrierLabel(order.carrier) ||
                          SHIPMENT_STATUS_LABELS[order.shipmentStatus] ||
                          order.shipmentStatus}
                        {order.shipmentStatus && order.carrier
                          ? ` (${SHIPMENT_STATUS_LABELS[order.shipmentStatus] || order.shipmentStatus})`
                          : ""}
                        {order.trackingCode ? ` · Mã vận đơn: ${order.trackingCode}` : ""}
                        {order.deliveredAt
                          ? ` · Giao lúc: ${formatDateTimeVN(order.deliveredAt)}`
                          : order.shippedAt
                          ? ` · Gửi lúc: ${formatDateTimeVN(order.shippedAt)}`
                          : ""}
                      </span>
                    )}
                  </div>

                  <div className="acc-order-total-col">
                    <div className="acc-order-total">
                      <span>Tổng tiền:</span>
                      <strong>{formatVND(order.totalAmount)}</strong>
                    </div>

                    <div className="acc-order-actions">
                      {canRetryVnpay && (
                        <button
                          type="button"
                          className="acc-btn acc-btn--primary"
                          disabled={isBusy}
                          onClick={() => handlePayNow(order.id)}
                        >
                          {isBusy ? "Đang chuyển..." : "Thanh toán VNPAY"}
                        </button>
                      )}

                      {canCancel && confirmCancelId !== order.id && (
                        <button
                          type="button"
                          className="acc-btn acc-btn--outline-danger"
                          disabled={isBusy}
                          onClick={() => setConfirmCancelId(order.id)}
                        >
                          Hủy đơn
                        </button>
                      )}

                      {canCancel && confirmCancelId === order.id && (
                        <div className="acc-confirm-inline">
                          <button
                            type="button"
                            className="acc-btn acc-btn--danger"
                            disabled={isBusy}
                            onClick={() => handleConfirmCancel(order.id)}
                          >
                            {isBusy ? "Đang hủy..." : "Xác nhận hủy"}
                          </button>
                          <button
                            type="button"
                            className="acc-btn acc-btn--ghost"
                            disabled={isBusy}
                            onClick={() => setConfirmCancelId(null)}
                          >
                            Giữ lại
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
