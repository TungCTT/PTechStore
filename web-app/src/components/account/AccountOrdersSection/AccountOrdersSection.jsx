import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatVND } from "../../category/categoryData";
import {
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  formatDateTimeVN,
} from "../accountHelpers";

const FILTER_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ xác nhận" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "SHIPPED", label: "Đang giao" },
  { key: "DELIVERED", label: "Đã giao" },
  { key: "CANCELLED", label: "Đã hủy" },
];

export default function AccountOrdersSection({
  orders = [],
  loading = false,
  onCancelOrder,
  onRetryVnpay,
}) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState(null);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "ALL") return orders;
    return orders.filter((order) => order.status === statusFilter);
  }, [orders, statusFilter]);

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
        <span className="acc-section-count">{orders.length} đơn hàng</span>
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

      {loading ? (
        <div className="acc-empty-box">Đang tải danh sách đơn hàng...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="acc-empty-box">
          <p>Không có đơn hàng nào ở trạng thái này.</p>
          <Link to="/" className="acc-link-cta">
            Mua sắm ngay
          </Link>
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
