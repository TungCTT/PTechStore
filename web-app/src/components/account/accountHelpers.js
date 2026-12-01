export const ORDER_STATUS_META = {
  PENDING: { label: "Chờ xác nhận", className: "acc-badge--warning" },
  CONFIRMED: { label: "Đã xác nhận", className: "acc-badge--info" },
  PROCESSING: { label: "Đang xử lý", className: "acc-badge--info" },
  SHIPPED: { label: "Đang giao", className: "acc-badge--primary" },
  DELIVERED: { label: "Đã giao", className: "acc-badge--success" },
  CANCELLED: { label: "Đã hủy", className: "acc-badge--danger" },
  RETURNED: { label: "Đã trả hàng", className: "acc-badge--muted" },
};

export const PAYMENT_STATUS_META = {
  PENDING: { label: "Chưa thanh toán", className: "acc-badge--warning" },
  PAID: { label: "Đã thanh toán", className: "acc-badge--success" },
  FAILED: { label: "Thanh toán thất bại", className: "acc-badge--danger" },
  REFUNDED: { label: "Đã hoàn tiền", className: "acc-badge--muted" },
};

export const PAYMENT_METHOD_LABELS = {
  COD: "Thanh toán khi nhận hàng / Tại cửa hàng",
  VNPAY: "VNPAY",
  BANK_TRANSFER: "Chuyển khoản ngân hàng",
  MOMO: "Ví MoMo",
  CREDIT_CARD: "Thẻ tín dụng",
  OTHER: "Khác",
};

export const SHIPMENT_STATUS_LABELS = {
  PREPARING: "Đang chuẩn bị hàng",
  SHIPPED: "Đã bàn giao vận chuyển",
  IN_TRANSIT: "Đang vận chuyển",
  DELIVERED: "Đã giao hàng",
  FAILED: "Giao thất bại",
  RETURNED: "Đã hoàn trả",
};

export const CARRIER_LABELS = {
  STORE_PICKUP: "Nhận tại cửa hàng",
  STANDARD_DELIVERY: "Giao hàng tiêu chuẩn",
};

export const formatCarrierLabel = (carrier) => {
  if (!carrier) return "";
  return CARRIER_LABELS[carrier] || carrier;
};

export const toLocalDateInputValue = (date = new Date()) => {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const parseLocalDateBoundary = (dateStr, endOfDay = false) => {
  if (!dateStr || typeof dateStr !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const dt = endOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt.getTime();
};

export const formatDateVN = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return String(dateStr);
  return new Intl.DateTimeFormat("vi-VN").format(date);
};

export const formatDateTimeVN = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return String(dateStr);
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export const maskPhone = (phone) => {
  if (!phone) return "Chưa cập nhật SĐT";
  if (phone.length < 6) return phone;
  return `${phone.slice(0, 3)}${"*".repeat(phone.length - 5)}${phone.slice(-2)}`;
};

export const getNextTierInfo = (tiers = [], points = 0, currentTierName = null) => {
  const sorted = [...tiers].sort(
    (a, b) => (Number(a.minPoints) || 0) - (Number(b.minPoints) || 0)
  );
  const safePoints = Number(points) || 0;

  const matchedByName = currentTierName
    ? sorted.find((t) => t.tierName?.toLowerCase() === currentTierName.toLowerCase())
    : null;

  const matchedByPoints = [...sorted]
    .reverse()
    .find((t) => safePoints >= (Number(t.minPoints) || 0));

  const currentTier = matchedByName || matchedByPoints || null;
  const currentThreshold = Number(currentTier?.minPoints) || 0;

  const nextTier =
    sorted.find((t) => (Number(t.minPoints) || 0) > Math.max(safePoints, currentThreshold)) ||
    null;

  const pointsNeeded = nextTier
    ? Math.max(0, (Number(nextTier.minPoints) || 0) - safePoints)
    : 0;

  let progressPercent = 100;
  if (nextTier) {
    const nextMin = Number(nextTier.minPoints) || 1;
    const span = Math.max(1, nextMin - currentThreshold);
    progressPercent = Math.min(
      100,
      Math.max(0, Math.round(((safePoints - currentThreshold) / span) * 100))
    );
  }

  return {
    sortedTiers: sorted,
    currentTier,
    nextTier,
    pointsNeeded,
    progressPercent,
  };
};
