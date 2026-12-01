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

const parseDate = (value) => {
  if (!value) return null;
  if (Array.isArray(value)) {
    // LocalDate/LocalDateTime có thể được serialize dạng mảng [yyyy, MM, dd, HH, mm, ss]
    const [y, m = 1, d = 1, hh = 0, mm = 0, ss = 0] = value;
    return new Date(y, m - 1, d, hh, mm, ss);
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const toTimestamp = (value) => {
  const d = parseDate(value);
  return d ? d.getTime() : 0;
};

export const formatDateTime = (value) => {
  const date = parseDate(value);
  if (!date) return value ? String(value) : "—";
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDate = (value) => {
  const date = parseDate(value);
  if (!date) return value ? String(value) : "—";
  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const pad = (n) => String(n).padStart(2, "0");

// yyyy-MM-dd theo giờ địa phương (dùng cho input type="date" và LocalDate)
export const toDateInputValue = (value = new Date()) => {
  const d = parseDate(value) || new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// yyyy-MM-ddTHH:mm (dùng cho input type="datetime-local")
export const toDateTimeInputValue = (value = new Date()) => {
  const d = parseDate(value) || new Date();
  return `${toDateInputValue(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// yyyy-MM-ddTHH:mm:ss gửi lên Backend (LocalDateTime)
export const toLocalDateTimePayload = (inputValue) => {
  if (!inputValue) return null;
  return inputValue.length === 16 ? `${inputValue}:00` : inputValue;
};

export const ORDER_STATUS_META = {
  PENDING: { label: "Chờ xác nhận", tone: "warning" },
  CONFIRMED: { label: "Đã xác nhận", tone: "info" },
  PROCESSING: { label: "Đang xử lý", tone: "info" },
  SHIPPED: { label: "Đang giao", tone: "info" },
  DELIVERED: { label: "Đã giao", tone: "success" },
  CANCELLED: { label: "Đã hủy", tone: "danger" },
  RETURNED: { label: "Hoàn trả", tone: "muted" },
};

export const PAYMENT_STATUS_META = {
  PENDING: { label: "Chờ thanh toán", tone: "warning" },
  PAID: { label: "Đã thanh toán", tone: "success" },
  FAILED: { label: "Thất bại", tone: "danger" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "muted" },
};

export const PAYMENT_METHOD_LABELS = {
  COD: "Thanh toán khi nhận hàng",
  BANK_TRANSFER: "Chuyển khoản",
  VNPAY: "VNPay",
  MOMO: "MoMo",
  CREDIT_CARD: "Thẻ tín dụng",
  OTHER: "Khác",
};

export const REFUND_STATUS_META = {
  PENDING: { label: "Chờ duyệt", tone: "warning" },
  APPROVED: { label: "Đã duyệt", tone: "info" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "success" },
  REJECTED: { label: "Từ chối", tone: "danger" },
  CANCELLED: { label: "Đã hủy", tone: "muted" },
};

export const SHIPMENT_STATUS_META = {
  PREPARING: { label: "Đang chuẩn bị", tone: "warning" },
  SHIPPED: { label: "Đang vận chuyển", tone: "info" },
  IN_TRANSIT: { label: "Đang trung chuyển", tone: "info" },
  DELIVERED: { label: "Đã giao hàng", tone: "success" },
  FAILED: { label: "Giao thất bại", tone: "danger" },
  RETURNED: { label: "Đã hoàn trả", tone: "muted" },
};

export const CARRIER_LABELS = {
  STORE_PICKUP: "Nhận tại cửa hàng",
  STANDARD_DELIVERY: "Giao hàng tiêu chuẩn",
};

export const getOrderStatusMeta = (status) =>
  ORDER_STATUS_META[status] || { label: status || "—", tone: "muted" };

export const getPaymentStatusMeta = (paymentStatus) =>
  PAYMENT_STATUS_META[paymentStatus] || {
    label: paymentStatus || "—",
    tone: "muted",
  };

export const getRefundStatusMeta = (status) =>
  REFUND_STATUS_META[status] || { label: status || "—", tone: "muted" };

export const getShipmentStatusMeta = (status) =>
  SHIPMENT_STATUS_META[status] || { label: status || "—", tone: "muted" };

export const formatCarrierLabel = (carrier) => {
  if (!carrier) return "—";
  return CARRIER_LABELS[carrier] || carrier;
};

export const shortId = (id) => (id ? String(id).slice(0, 8).toUpperCase() : "—");
