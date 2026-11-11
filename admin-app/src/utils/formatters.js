export const formatVND = (amount) => {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return "0 ₫";
  return `${num.toLocaleString("vi-VN")} ₫`;
};

export const formatCurrency = formatVND;

export const formatNumber = (val) => {
  const num = Number(val || 0);
  if (Number.isNaN(num)) return "0";
  return num.toLocaleString("vi-VN");
};

export const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const ORDER_STATUS_META = {
  PENDING: { label: "Chờ xác nhận", tone: "warning" },
  CONFIRMED: { label: "Đã xác nhận", tone: "info" },
  SHIPPING: { label: "Đang giao hàng", tone: "primary" },
  DELIVERED: { label: "Đã giao thành công", tone: "success" },
  CANCELLED: { label: "Đã hủy", tone: "danger" },
};

const PAYMENT_STATUS_META = {
  UNPAID: { label: "Chưa thanh toán", tone: "warning" },
  PAID: { label: "Đã thanh toán", tone: "success" },
  FAILED: { label: "Thanh toán lỗi", tone: "danger" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "info" },
};

export const getOrderStatusMeta = (status) =>
  ORDER_STATUS_META[status] || { label: status || "PENDING", tone: "warning" };

export const getPaymentStatusMeta = (paymentStatus) =>
  PAYMENT_STATUS_META[paymentStatus] || {
    label: paymentStatus || "UNPAID",
    tone: "warning",
  };
