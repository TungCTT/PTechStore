import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { formatVND } from "../../components/category/categoryData";
import { useAppDispatch } from "../../redux/hooks";
import { fetchCurrentUser } from "../../redux/slices/authSlice";
import { getToken } from "../../services/localStorageService";
import { getOrderByCode } from "../../services/orderService";
import "./OrderResult.css";

const ORDER_STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang xử lý",
  SHIPPED: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
  RETURNED: "Đã trả hàng",
};

const PAYMENT_STATUS_LABELS = {
  PENDING: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán thất bại",
  REFUNDED: "Đã hoàn tiền",
};

const PAYMENT_METHOD_LABELS = {
  COD: "Thanh toán khi nhận hàng / Tại cửa hàng",
  VNPAY: "VNPAY",
  BANK_TRANSFER: "Chuyển khoản ngân hàng",
  MOMO: "Ví MoMo",
  CREDIT_CARD: "Thẻ tín dụng",
  OTHER: "Khác",
};

export default function OrderResult() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const stateOrder = location.state?.order || null;
  const orderCodeParam = searchParams.get("orderCode") || stateOrder?.orderCode || "";
  const paymentStatusParam = searchParams.get("paymentStatus") || "";
  const transactionCodeParam = searchParams.get("transactionCode") || "";
  const amountParam = searchParams.get("amount");
  const methodParam = searchParams.get("method") || "";
  const errorMessageParam = searchParams.get("message") || "";

  const [order, setOrder] = useState(stateOrder);
  const [loading, setLoading] = useState(Boolean(!stateOrder && orderCodeParam));

  useEffect(() => {
    window.scrollTo(0, 0);
    if (stateOrder || !orderCodeParam) return;

    let active = true;
    setLoading(true);
    getOrderByCode(orderCodeParam)
      .then((data) => {
        if (active && data) {
          setOrder(data);
        }
      })
      .catch(() => {
        // Keep query param summary if fetching order details fails
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderCodeParam, stateOrder]);

  const effectivePaymentStatus =
    order?.paymentStatus || paymentStatusParam || "PENDING";
  const isPaymentFailed = effectivePaymentStatus === "FAILED";
  const effectiveMethod = order?.paymentMethod || methodParam || "COD";
  const effectiveAmount =
    order?.totalAmount ?? (amountParam ? Number(amountParam) : null);

  useEffect(() => {
    if (effectivePaymentStatus === "PAID" && getToken()) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, effectivePaymentStatus]);

  return (
    <div className="order-result-page">
      <div className="container order-result-container">
        <div className="order-result-card">
          <div
            className={`order-result-icon ${
              isPaymentFailed ? "is-failed" : "is-success"
            }`}
            aria-hidden="true"
          >
            {isPaymentFailed ? "!" : "✓"}
          </div>

          <h1 className="order-result-title">
            {isPaymentFailed
              ? "Thanh toán chưa hoàn tất"
              : effectivePaymentStatus === "PAID"
              ? "Thanh toán & Đặt hàng thành công!"
              : "Đặt hàng thành công!"}
          </h1>

          <p className="order-result-subtitle">
            {isPaymentFailed
              ? errorMessageParam ||
                "Giao dịch VNPAY chưa được thanh toán hoặc đã bị hủy."
              : "Cảm ơn bạn đã mua sắm tại PTechStore. Thông tin đơn hàng của bạn đã được ghi nhận."}
          </p>

          {loading ? (
            <div className="order-result-loading">
              Đang tải chi tiết đơn hàng...
            </div>
          ) : (
            <div className="order-result-details">
              {orderCodeParam && (
                <div className="order-result-row">
                  <span>Mã đơn hàng</span>
                  <strong className="is-code">{orderCodeParam}</strong>
                </div>
              )}

              {order?.status && (
                <div className="order-result-row">
                  <span>Trạng thái đơn hàng</span>
                  <strong>
                    {ORDER_STATUS_LABELS[order.status] || order.status}
                  </strong>
                </div>
              )}

              <div className="order-result-row">
                <span>Phương thức thanh toán</span>
                <strong>
                  {PAYMENT_METHOD_LABELS[effectiveMethod] || effectiveMethod}
                </strong>
              </div>

              <div className="order-result-row">
                <span>Trạng thái thanh toán</span>
                <strong
                  className={isPaymentFailed ? "is-danger" : "is-highlight"}
                >
                  {PAYMENT_STATUS_LABELS[effectivePaymentStatus] ||
                    effectivePaymentStatus}
                </strong>
              </div>

              {transactionCodeParam && (
                <div className="order-result-row">
                  <span>Mã giao dịch VNPAY</span>
                  <strong>{transactionCodeParam}</strong>
                </div>
              )}

              {order?.recipientName && (
                <div className="order-result-row">
                  <span>Người nhận</span>
                  <strong>
                    {order.recipientName} - {order.recipientPhone}
                  </strong>
                </div>
              )}

              {order?.shippingAddress && (
                <div className="order-result-row">
                  <span>Địa chỉ nhận hàng</span>
                  <strong>{order.shippingAddress}</strong>
                </div>
              )}

              {order?.voucherCode && (
                <div className="order-result-row">
                  <span>Mã khuyến mãi áp dụng</span>
                  <strong>{order.voucherCode}</strong>
                </div>
              )}

              {effectiveAmount !== null && (
                <div className="order-result-row order-result-row--total">
                  <span>Tổng thanh toán</span>
                  <strong className="is-total">
                    {formatVND(effectiveAmount)}
                  </strong>
                </div>
              )}
            </div>
          )}

          {order?.items?.length > 0 && (
            <div className="order-result-items">
              <h3>Sản phẩm trong đơn</h3>
              <ul>
                {order.items.map((item) => (
                  <li key={item.id || item.variantId}>
                    <span className="order-result-item-name">
                      {item.itemName} × {item.quantity}
                    </span>
                    <strong>{formatVND(item.subtotal)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="order-result-actions">
            <Link to="/" className="order-result-btn is-primary">
              Tiếp tục mua sắm
            </Link>
            <Link to="/account?tab=orders" className="order-result-btn is-secondary">
              Xem đơn hàng của tôi
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
