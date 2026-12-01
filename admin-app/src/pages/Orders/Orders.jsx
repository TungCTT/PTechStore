import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  upsertOrder,
  upsertVoucher,
  removeVoucherLocal,
  upsertPromotion,
  removePromotionLocal,
  fetchAllAdminData,
} from "../../redux/slices/adminDataSlice";
import {
  updateOrderStatus,
  getOrderById,
  createVoucher,
  deleteVoucher,
  createPromotion,
  deletePromotion,
} from "../../services/orderService";
import { computeSnapshotHash } from "../../services/concurrencyService";
import { broadcastAdminMutation } from "../../hooks/useMultiTabSync";
import useAutoDraft from "../../hooks/useAutoDraft";
import useNotification from "../../hooks/useNotification";
import { STORAGE_KEYS } from "../../constants/storageKeys";
import { normalizeSearchText } from "../../utils/slugify";
import {
  formatCurrency,
  formatDateTime,
  formatDate,
  toDateInputValue,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  getShipmentStatusMeta,
  formatCarrierLabel,
  PAYMENT_METHOD_LABELS,
} from "../../utils/formatters";
import { applyConditions } from "../../utils/filterConditions";
import { exportRowsToCsv } from "../../utils/exportCsv";
import FilterBar from "../../components/common/FilterBar/FilterBar";
import DataTable from "../../components/common/DataTable/DataTable";
import TextField from "../../components/common/TextField/TextField";
import AutocompleteField from "../../components/common/AutocompleteField/AutocompleteField";
import Button from "../../components/common/Button/Button";
import DraftBanner from "../../components/common/DraftBanner/DraftBanner";
import ConflictModal from "../../components/common/ConflictModal/ConflictModal";
import "./Orders.css";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

const PAYMENT_STATUSES = ["PENDING", "PAID", "FAILED", "REFUNDED"];
const VNPAY_FULFILLMENT_STATUSES = ["PROCESSING", "SHIPPED", "DELIVERED"];

const isStorePickupOrder = (order) =>
  String(order?.shippingAddress || "")
    .trim()
    .toLowerCase()
    .startsWith("nhận tại cửa hàng");

const isVnpayFulfillmentBlocked = (order, targetStatus) =>
  order?.paymentMethod === "VNPAY" &&
  order?.paymentStatus !== "PAID" &&
  VNPAY_FULFILLMENT_STATUSES.includes(targetStatus);

const INITIAL_VOUCHER_DRAFT = {
  code: "",
  type: "FIXED",
  value: "100000",
  minOrderValue: "1000000",
  maxDiscount: "200000",
  usageLimit: "50",
  startDate: toDateInputValue(),
  endDate: "2026-12-31",
  isActive: true,
};

const INITIAL_PROMO_DRAFT = {
  name: "",
  description: "",
  startDate: toDateInputValue(),
  endDate: "2026-12-31",
  variantId: "",
  discountType: "PERCENTAGE",
  discountValue: "10",
};

function Orders() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isFormTabActive, openFormTab, closeFormTab } = useOutletContext();
  const { orders, vouchers, promotions, variants, products } = useAppSelector(
    (state) => state.adminData
  );
  const { showSuccess, showError } = useNotification();

  const sectionFromUrl = searchParams.get("section") || "orders";
  const [activeTab, setActiveTab] = useState(sectionFromUrl);

  useEffect(() => {
    const sec = searchParams.get("section") || "orders";
    setActiveTab(sec);
    setSelectedIds([]);
  }, [searchParams]);

  const handleSwitchSection = (sec) => {
    closeFormTab();
    setSearchParams({ section: sec });
  };

  // Bộ lọc
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [onlyPending, setOnlyPending] = useState(false);
  const [advConditions, setAdvConditions] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [shipmentCarrier, setShipmentCarrier] = useState("");
  const [shipmentTrackingCode, setShipmentTrackingCode] = useState("");
  const [conflictState, setConflictState] = useState(null);

  // Voucher Draft
  const {
    values: voucherValues,
    setValues: setVoucherValues,
    hasDraft: hasVoucherDraft,
    draftSavedAt: voucherDraftSavedAt,
    clearDraft: clearVoucherDraft,
  } = useAutoDraft(
    `${STORAGE_KEYS.DRAFT_PREFIX}voucher_new`,
    INITIAL_VOUCHER_DRAFT
  );

  // Promotion Draft
  const {
    values: promoValues,
    setValues: setPromoValues,
    hasDraft: hasPromoDraft,
    draftSavedAt: promoDraftSavedAt,
    clearDraft: clearPromoDraft,
  } = useAutoDraft(
    `${STORAGE_KEYS.DRAFT_PREFIX}promotion_new`,
    INITIAL_PROMO_DRAFT
  );

  const productMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [products]);

  const variantOptions = useMemo(
    () =>
      variants.map((v) => ({
        value: v.id,
        label: `${v.sku} — ${productMap[v.productId]?.name || "Sản phẩm"}`,
        subLabel: formatCurrency(v.price),
      })),
    [variants, productMap]
  );

  const syncShipmentDraft = useCallback((order) => {
    if (!order) return;
    setShipmentCarrier(order.carrier === "STORE_PICKUP" ? "" : order.carrier || "");
    setShipmentTrackingCode(order.trackingCode || "");
  }, []);

  const handleOpenOrderDetailTab = useCallback(
    (order) => {
      setSelectedOrder(order);
      syncShipmentDraft(order);
      openFormTab(`#Đơn #${order.orderCode}`);
    },
    [openFormTab, syncShipmentDraft]
  );

  const handleUpdateOrderStatus = useCallback(
    async (
      order,
      nextStatus,
      nextPaymentStatus,
      forceOverwrite = false,
      shipmentExtra = {}
    ) => {
      const baseHash = computeSnapshotHash(order, ["status", "paymentStatus"]);
      const payload = {
        status: nextStatus || order.status,
      };
      if (
        nextPaymentStatus !== undefined &&
        nextPaymentStatus !== null &&
        nextPaymentStatus !== ""
      ) {
        payload.paymentStatus = nextPaymentStatus;
      }
      if (shipmentExtra.carrier && shipmentExtra.carrier.trim()) {
        payload.carrier = shipmentExtra.carrier.trim();
      }
      if (shipmentExtra.trackingCode && shipmentExtra.trackingCode.trim()) {
        payload.trackingCode = shipmentExtra.trackingCode.trim();
      }

      try {
        const updated = await updateOrderStatus(order.id, payload, {
          baseHash,
          forceOverwrite,
        });
        dispatch(upsertOrder(updated));
        if (selectedOrder?.id === updated.id) {
          setSelectedOrder(updated);
          syncShipmentDraft(updated);
        }
        if (payload.status === "CANCELLED") {
          dispatch(fetchAllAdminData({ silent: true }));
        }
        broadcastAdminMutation({
          summary: `Đơn hàng #${order.orderCode} chuyển sang ${payload.status}`,
        });
        showSuccess(`Đã cập nhật trạng thái đơn #${order.orderCode}.`);
        setConflictState(null);
      } catch (err) {
        if (err.isConflict) {
          setConflictState({
            orderId: order.id,
            latestServerData: err.latestServerData,
            localDraftData: payload,
          });
        } else {
          showError(err.message);
        }
      }
    },
    [dispatch, selectedOrder?.id, showError, showSuccess, syncShipmentDraft]
  );

  const orderAdvancedFields = useMemo(
    () => [
      {
        key: "orderCode",
        label: "Order Code",
        type: "text",
        getValue: (o) => o.orderCode || "",
      },
      {
        key: "paymentStatus",
        label: "Payment Status",
        type: "select",
        options: PAYMENT_STATUSES.map((ps) => ({
          value: ps,
          label: getPaymentStatusMeta(ps).label,
        })),
        getValue: (o) => o.paymentStatus || "",
      },
      {
        key: "totalAmount",
        label: "Total Amount",
        type: "number",
        getValue: (o) => Number(o.totalAmount) || 0,
      },
      {
        key: "createdAt",
        label: "Order Date",
        type: "date",
        getValue: (o) => o.createdAt || o.orderDate,
      },
    ],
    []
  );

  const filteredList = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    if (activeTab === "orders") {
      const base = orders.filter((o) => {
        if (statusFilter && o.status !== statusFilter) return false;
        if (onlyPending && o.status !== "PENDING") return false;
        if (!q) return true;
        return (
          normalizeSearchText(o.orderCode || "").includes(q) ||
          normalizeSearchText(o.recipientName || "").includes(q) ||
          normalizeSearchText(o.recipientPhone || "").includes(q) ||
          normalizeSearchText(o.shippingAddress || "").includes(q)
        );
      });
      return applyConditions(base, advConditions, orderAdvancedFields);
    }

    if (activeTab === "vouchers") {
      return vouchers.filter(
        (v) => !q || normalizeSearchText(v.code || "").includes(q)
      );
    }

    return promotions.filter(
      (pr) =>
        !q ||
        normalizeSearchText(pr.name || "").includes(q) ||
        normalizeSearchText(pr.description || "").includes(q)
    );
  }, [
    activeTab,
    orders,
    vouchers,
    promotions,
    statusFilter,
    onlyPending,
    searchQuery,
    advConditions,
    orderAdvancedFields,
  ]);

  const duplicateVoucher = useMemo(() => {
    const c = normalizeSearchText(voucherValues.code);
    if (!c) return null;
    return vouchers.find((v) => normalizeSearchText(v.code) === c) || null;
  }, [voucherValues.code, vouchers]);

  const handleCreateVoucher = async (e) => {
    e.preventDefault();
    if (!voucherValues.code.trim()) {
      showError("Vui lòng nhập mã giảm giá (Voucher Code).");
      return;
    }
    if (duplicateVoucher) {
      showError("Mã giảm giá (Voucher) đã tồn tại.");
      return;
    }

    try {
      const created = await createVoucher({
        code: voucherValues.code.trim().toUpperCase(),
        type: voucherValues.type,
        value: Number(voucherValues.value) || 0,
        minOrderValue: Number(voucherValues.minOrderValue) || 0,
        maxDiscount: Number(voucherValues.maxDiscount) || 0,
        usageLimit: Number(voucherValues.usageLimit) || 10,
        startDate: voucherValues.startDate,
        endDate: voucherValues.endDate,
        isActive: true,
      });
      dispatch(upsertVoucher(created));
      clearVoucherDraft(INITIAL_VOUCHER_DRAFT);
      broadcastAdminMutation({
        summary: `Mã giảm giá "${created.code}" vừa được tạo`,
      });
      showSuccess(`Đã tạo mã giảm giá "${created.code}".`);
      closeFormTab();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleCreatePromotion = async (e) => {
    e.preventDefault();
    if (!promoValues.name.trim() || !promoValues.variantId) {
      showError("Vui lòng nhập tên chương trình và chọn mã SKU khuyến mãi.");
      return;
    }

    try {
      const created = await createPromotion({
        name: promoValues.name.trim(),
        description: promoValues.description.trim(),
        startDate: promoValues.startDate,
        endDate: promoValues.endDate,
        items: [
          {
            variantId: promoValues.variantId,
            type: promoValues.discountType,
            value: Number(promoValues.discountValue) || 0,
          },
        ],
      });
      dispatch(upsertPromotion(created));
      clearPromoDraft(INITIAL_PROMO_DRAFT);
      showSuccess(`Đã tạo chương trình khuyến mãi "${created.name}".`);
      closeFormTab();
    } catch (err) {
      showError(err.message);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0 || activeTab === "orders") return;
    if (!window.confirm(`Xóa ${selectedIds.length} mục đã chọn?`)) return;

    try {
      for (const id of selectedIds) {
        if (activeTab === "vouchers") {
          await deleteVoucher(id);
          dispatch(removeVoucherLocal(id));
        } else if (activeTab === "promotions") {
          await deletePromotion(id);
          dispatch(removePromotionLocal(id));
        }
      }
      setSelectedIds([]);
      showSuccess(`Đã xóa ${selectedIds.length} bản ghi.`);
    } catch (err) {
      showError(err.message);
    }
  };

  const columns = useMemo(() => {
    if (activeTab === "orders") {
      return [
        {
          key: "orderCode",
          title: "Order Code",
          width: "14%",
          sortValue: (o) => o.orderCode || "",
          exportValue: (o) => o.orderCode || "",
          render: (o) => (
            <button
              type="button"
              className="text-link"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenOrderDetailTab(o);
              }}
            >
              #{o.orderCode}
            </button>
          ),
        },
        {
          key: "recipientName",
          title: "Customer & Phone",
          width: "24%",
          sortValue: (o) => o.recipientName || "",
          exportValue: (o) => `${o.recipientName} (${o.recipientPhone})`,
          render: (o) => (
            <div>
              <strong>{o.recipientName}</strong>{" "}
              <span className="text-muted">({o.recipientPhone})</span>
            </div>
          ),
        },
        {
          key: "totalAmount",
          title: "Total Amount",
          width: "15%",
          sortValue: (o) => Number(o.totalAmount) || 0,
          exportValue: (o) => Number(o.totalAmount) || 0,
          render: (o) => <strong>{formatCurrency(o.totalAmount)}</strong>,
        },
        {
          key: "status",
          title: "Order Status",
          width: "18%",
          sortValue: (o) => o.status || "",
          exportValue: (o) => o.status || "",
          render: (o) => {
            const stMeta = getOrderStatusMeta(o.status);
            return (
              <select
                className={`status-select tone-${stMeta.tone}`}
                value={o.status}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) =>
                  handleUpdateOrderStatus(o, e.target.value, undefined)
                }
              >
                {ORDER_STATUSES.map((st) => (
                  <option
                    key={st}
                    value={st}
                    disabled={isVnpayFulfillmentBlocked(o, st)}
                  >
                    {getOrderStatusMeta(st).label}
                  </option>
                ))}
              </select>
            );
          },
        },
        {
          key: "paymentStatus",
          title: "Payment Status",
          width: "15%",
          sortValue: (o) => o.paymentStatus || "",
          exportValue: (o) => o.paymentStatus || "",
          render: (o) => {
            const payMeta = getPaymentStatusMeta(o.paymentStatus);
            return (
              <select
                className={`status-select tone-${payMeta.tone}`}
                value={o.paymentStatus}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) =>
                  handleUpdateOrderStatus(o, o.status, e.target.value)
                }
              >
                {PAYMENT_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {getPaymentStatusMeta(ps).label}
                  </option>
                ))}
              </select>
            );
          },
        },
        {
          key: "createdAt",
          title: "Created On",
          width: "14%",
          sortValue: (o) => o.createdAt || o.orderDate || "",
          exportValue: (o) => formatDateTime(o.createdAt || o.orderDate),
          render: (o) => formatDateTime(o.createdAt || o.orderDate),
        },
      ];
    }

    if (activeTab === "vouchers") {
      return [
        {
          key: "code",
          title: "Voucher Code",
          width: "22%",
          sortValue: (v) => v.code || "",
          exportValue: (v) => v.code || "",
          render: (v) => <strong className="mono">{v.code}</strong>,
        },
        {
          key: "value",
          title: "Discount",
          width: "20%",
          sortValue: (v) => Number(v.value) || 0,
          exportValue: (v) =>
            v.type === "PERCENTAGE" ? `${v.value}%` : v.value,
          render: (v) =>
            v.type === "PERCENTAGE" ? `${v.value}%` : formatCurrency(v.value),
        },
        {
          key: "minOrderValue",
          title: "Min Order",
          width: "20%",
          sortValue: (v) => Number(v.minOrderValue) || 0,
          exportValue: (v) => Number(v.minOrderValue) || 0,
          render: (v) => formatCurrency(v.minOrderValue),
        },
        {
          key: "usage",
          title: "Used / Limit",
          width: "16%",
          sortValue: (v) => Number(v.usedCount) || 0,
          exportValue: (v) => `${v.usedCount || 0}/${v.usageLimit}`,
          render: (v) => `${v.usedCount || 0} / ${v.usageLimit}`,
        },
        {
          key: "active",
          title: "Active",
          width: "10%",
          sortable: false,
          exportValue: (v) => (v.isActive !== false ? "yes" : "no"),
          render: (v) => (v.isActive !== false ? "yes" : "no"),
        },
      ];
    }

    return [
      {
        key: "name",
        title: "Promotion Name",
        width: "32%",
        sortValue: (p) => p.name || "",
        exportValue: (p) => p.name || "",
        render: (p) => <strong>{p.name}</strong>,
      },
      {
        key: "description",
        title: "Description",
        width: "28%",
        sortValue: (p) => p.description || "",
        exportValue: (p) => p.description || "",
        render: (p) => p.description || "—",
      },
      {
        key: "items",
        title: "SKUs Count",
        width: "14%",
        sortValue: (p) => p.items?.length || 0,
        exportValue: (p) => p.items?.length || 0,
        render: (p) => `${p.items?.length || 0} SKU`,
      },
      {
        key: "dates",
        title: "Period",
        width: "18%",
        sortable: false,
        exportValue: (p) =>
          `${formatDate(p.startDate)} - ${formatDate(p.endDate)}`,
        render: (p) =>
          `${formatDate(p.startDate)} → ${formatDate(p.endDate)}`,
      },
      {
        key: "active",
        title: "Active",
        width: "8%",
        sortable: false,
        exportValue: (p) => (p.active !== false ? "yes" : "no"),
        render: (p) => (p.active !== false ? "yes" : "no"),
      },
    ];
  }, [activeTab, handleOpenOrderDetailTab, handleUpdateOrderStatus]);

  return (
    <div className="orders-page">
      <ConflictModal
        conflict={conflictState}
        onCancel={() => setConflictState(null)}
        onReloadLatest={async () => {
          if (!conflictState) return;
          const latest = await getOrderById(conflictState.orderId);
          dispatch(upsertOrder(latest));
          setConflictState(null);
          showSuccess("Đã tải trạng thái đơn hàng mới nhất.");
        }}
        onForceOverwrite={() => {
          if (!conflictState) return;
          handleUpdateOrderStatus(
            { id: conflictState.orderId, orderCode: "" },
            conflictState.localDraftData.status,
            conflictState.localDraftData.paymentStatus,
            true,
            {
              carrier: conflictState.localDraftData.carrier,
              trackingCode: conflictState.localDraftData.trackingCode,
            }
          );
        }}
      />

      <div className="section-switch">
        <button
          type="button"
          className={`sec-btn ${activeTab === "orders" ? "is-active" : ""}`}
          onClick={() => handleSwitchSection("orders")}
        >
          Orders ({orders.length})
        </button>
        <button
          type="button"
          className={`sec-btn ${
            activeTab === "vouchers" ? "is-active" : ""
          }`}
          onClick={() => handleSwitchSection("vouchers")}
        >
          Vouchers ({vouchers.length})
        </button>
        <button
          type="button"
          className={`sec-btn ${
            activeTab === "promotions" ? "is-active" : ""
          }`}
          onClick={() => handleSwitchSection("promotions")}
        >
          Promotions ({promotions.length})
        </button>
      </div>

      {/* CHẾ ĐỘ 1: TAB DANH SÁCH CHÍNH */}
      {!isFormTabActive && (
        <>
          <FilterBar
            searchLabel="Search in Code, Customer, Phone columns"
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            statusLabel={activeTab === "orders" ? "Order Status" : undefined}
            statusOptions={
              activeTab === "orders"
                ? ORDER_STATUSES.map((st) => ({
                    value: st,
                    label: getOrderStatusMeta(st).label,
                  }))
                : []
            }
            statusValue={statusFilter}
            onStatusChange={setStatusFilter}
            toggleLabel={activeTab === "orders" ? "Only Pending Orders" : undefined}
            toggleChecked={onlyPending}
            onToggleChange={activeTab === "orders" ? setOnlyPending : undefined}
            advancedFields={activeTab === "orders" ? orderAdvancedFields : []}
            conditions={advConditions}
            onConditionChange={(key, nextVal) =>
              setAdvConditions((prev) => ({ ...prev, [key]: nextVal }))
            }
            onClearConditions={() => setAdvConditions({})}
            onClearAll={() => {
              setSearchQuery("");
              setStatusFilter("");
              setOnlyPending(false);
              setAdvConditions({});
            }}
          />

          <DataTable
            columns={columns}
            rows={filteredList}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onAdd={
              activeTab === "orders"
                ? undefined
                : () =>
                    openFormTab(
                      activeTab === "vouchers"
                        ? "#Thêm Voucher"
                        : "#Thêm Khuyến mãi"
                    )
            }
            onViewSelected={() => {
              if (activeTab === "orders") {
                const found = filteredList.find((o) => o.id === selectedIds[0]);
                if (found) handleOpenOrderDetailTab(found);
              }
            }}
            onDeleteSelected={
              activeTab === "orders" ? undefined : handleDeleteSelected
            }
            onExportCsv={() =>
              exportRowsToCsv(`ptech_${activeTab}`, columns, filteredList)
            }
          />
        </>
      )}

      {/* CHẾ ĐỘ 2: TAB CHI TIẾT ĐƠN HÀNG / TẠO VOUCHER / TẠO KHUYẾN MÃI */}
      {isFormTabActive && (
        <div className="form-tab-sheet">
          {activeTab === "orders" && selectedOrder && (
            <>
              <div className="form-tab-head">
                <div>
                  <h2>Order Detail: #{selectedOrder.orderCode}</h2>
                  <p>
                    Người nhận: <strong>{selectedOrder.recipientName}</strong> • SĐT:{" "}
                    <strong>{selectedOrder.recipientPhone}</strong> • Địa chỉ:{" "}
                    {selectedOrder.shippingAddress}
                  </p>
                </div>
                <Button size="sm" variant="ghost" onClick={closeFormTab}>
                  ← Quay lại #Đơn hàng(Main)
                </Button>
              </div>

              <div className="form-row-2">
                <div className="ptech-field">
                  <label className="ptech-field__label">Order Status</label>
                  <select
                    className="ptech-field__input"
                    value={selectedOrder.status}
                    onChange={(e) =>
                      handleUpdateOrderStatus(
                        selectedOrder,
                        e.target.value,
                        undefined,
                        false,
                        isStorePickupOrder(selectedOrder)
                          ? {}
                          : {
                              carrier: shipmentCarrier,
                              trackingCode: shipmentTrackingCode,
                            }
                      )
                    }
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option
                        key={st}
                        value={st}
                        disabled={isVnpayFulfillmentBlocked(selectedOrder, st)}
                      >
                        {getOrderStatusMeta(st).label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="ptech-field">
                  <label className="ptech-field__label">Payment Status</label>
                  <select
                    className="ptech-field__input"
                    value={selectedOrder.paymentStatus}
                    onChange={(e) =>
                      handleUpdateOrderStatus(
                        selectedOrder,
                        selectedOrder.status,
                        e.target.value
                      )
                    }
                  >
                    {PAYMENT_STATUSES.map((ps) => (
                      <option key={ps} value={ps}>
                        {getPaymentStatusMeta(ps).label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="order-shipment-box">
                <div className="order-shipment-head">
                  <div>
                    <strong>Thông tin vận chuyển / nhận hàng</strong>
                    <span className="order-shipment-sub">
                      {isStorePickupOrder(selectedOrder)
                        ? "Nhận tại cửa hàng"
                        : "Giao hàng tận nơi"}{" "}
                      ·{" "}
                      {PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod] ||
                        selectedOrder.paymentMethod}
                    </span>
                  </div>
                  <span
                    className={`status-pill tone-${
                      selectedOrder.shipmentStatus
                        ? getShipmentStatusMeta(selectedOrder.shipmentStatus).tone
                        : "muted"
                    }`}
                  >
                    {selectedOrder.shipmentStatus
                      ? getShipmentStatusMeta(selectedOrder.shipmentStatus).label
                      : "Chưa tạo vận đơn"}
                  </span>
                </div>

                {selectedOrder.paymentMethod === "VNPAY" &&
                  selectedOrder.paymentStatus !== "PAID" && (
                    <div className="order-shipment-note">
                      Đơn VNPAY chưa thanh toán — chỉ có thể chuyển sang Đang xử lý,
                      Đang giao hoặc Đã giao sau khi thanh toán thành công.
                    </div>
                  )}

                <div className="order-shipment-meta">
                  <div>
                    <span>Đơn vị vận chuyển:</span>{" "}
                    <strong>{formatCarrierLabel(selectedOrder.carrier)}</strong>
                  </div>
                  <div>
                    <span>Mã vận đơn:</span>{" "}
                    <strong className="mono">
                      {selectedOrder.trackingCode || "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Ngày gửi:</span>{" "}
                    <strong>{formatDateTime(selectedOrder.shippedAt)}</strong>
                  </div>
                  <div>
                    <span>Ngày giao:</span>{" "}
                    <strong>{formatDateTime(selectedOrder.deliveredAt)}</strong>
                  </div>
                </div>

                {!isStorePickupOrder(selectedOrder) &&
                  selectedOrder.status !== "CANCELLED" &&
                  selectedOrder.status !== "RETURNED" && (
                    <div className="order-shipment-form">
                      <div className="ptech-field">
                        <label className="ptech-field__label">
                          Đơn vị vận chuyển
                        </label>
                        <input
                          type="text"
                          list="ptech-carrier-options"
                          className="ptech-field__input"
                          value={shipmentCarrier}
                          onChange={(e) => setShipmentCarrier(e.target.value)}
                          placeholder="VD: GHN, GHTK, VNPost..."
                        />
                        <datalist id="ptech-carrier-options">
                          <option value="GHN" />
                          <option value="GHTK" />
                          <option value="VNPost" />
                          <option value="Viettel Post" />
                          <option value="J&T Express" />
                          <option value="STANDARD_DELIVERY" />
                        </datalist>
                      </div>

                      <div className="ptech-field">
                        <label className="ptech-field__label">Mã vận đơn</label>
                        <input
                          type="text"
                          className="ptech-field__input"
                          value={shipmentTrackingCode}
                          onChange={(e) => setShipmentTrackingCode(e.target.value)}
                          placeholder="VD: GHN-998877"
                        />
                      </div>

                      <div className="order-shipment-actions">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!VNPAY_FULFILLMENT_STATUSES.includes(selectedOrder.status)}
                          onClick={() =>
                            handleUpdateOrderStatus(
                              selectedOrder,
                              selectedOrder.status,
                              undefined,
                              false,
                              {
                                carrier: shipmentCarrier,
                                trackingCode: shipmentTrackingCode,
                              }
                            )
                          }
                        >
                          Lưu vận đơn
                        </Button>
                        {!VNPAY_FULFILLMENT_STATUSES.includes(selectedOrder.status) && (
                          <span className="order-shipment-hint">
                            Chuyển sang Đang xử lý / Đang giao để lưu vận đơn.
                          </span>
                        )}
                      </div>
                    </div>
                  )}
              </div>

              <div className="dt-scroll">
                <table className="dt-table">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Item Name</th>
                      <th>Unit Price</th>
                      <th>Quantity</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedOrder.items || []).map((it) => (
                      <tr key={it.id || it.variantId}>
                        <td className="mono">{it.sku || "—"}</td>
                        <td>{it.itemName || "Sản phẩm"}</td>
                        <td>{formatCurrency(it.unitPrice)}</td>
                        <td>{it.quantity}</td>
                        <td>
                          <strong>{formatCurrency(it.subtotal)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === "vouchers" && (
            <>
              <div className="form-tab-head">
                <div>
                  <h2>Create New Voucher</h2>
                  <p>Kiểm tra trùng mã giảm giá tự động và lưu nháp khi nhập.</p>
                </div>
                <Button size="sm" variant="ghost" onClick={closeFormTab}>
                  ← Quay lại #Voucher(Main)
                </Button>
              </div>

              <DraftBanner
                hasDraft={hasVoucherDraft}
                draftSavedAt={voucherDraftSavedAt}
                onClearDraft={() => clearVoucherDraft(INITIAL_VOUCHER_DRAFT)}
              />

              <form onSubmit={handleCreateVoucher} className="form-grid">
                <div className="form-row-2">
                  <TextField
                    label="Voucher Code (In hoa)"
                    value={voucherValues.code}
                    onChange={(e) =>
                      setVoucherValues((prev) => ({
                        ...prev,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    error={
                      duplicateVoucher
                        ? "Mã giảm giá (Voucher) đã tồn tại"
                        : ""
                    }
                    required
                  />

                  <div className="ptech-field">
                    <label className="ptech-field__label">Discount Type</label>
                    <select
                      className="ptech-field__input"
                      value={voucherValues.type}
                      onChange={(e) =>
                        setVoucherValues((prev) => ({
                          ...prev,
                          type: e.target.value,
                        }))
                      }
                    >
                      <option value="FIXED">FIXED (VNĐ)</option>
                      <option value="PERCENTAGE">PERCENTAGE (%)</option>
                    </select>
                  </div>
                </div>

                <div className="form-row-3">
                  <TextField
                    type="number"
                    label="Discount Value"
                    value={voucherValues.value}
                    onChange={(e) =>
                      setVoucherValues((prev) => ({
                        ...prev,
                        value: e.target.value,
                      }))
                    }
                  />
                  <TextField
                    type="number"
                    label="Min Order Value (VNĐ)"
                    value={voucherValues.minOrderValue}
                    onChange={(e) =>
                      setVoucherValues((prev) => ({
                        ...prev,
                        minOrderValue: e.target.value,
                      }))
                    }
                  />
                  <TextField
                    type="number"
                    label="Usage Limit"
                    value={voucherValues.usageLimit}
                    onChange={(e) =>
                      setVoucherValues((prev) => ({
                        ...prev,
                        usageLimit: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="form-row-2">
                  <TextField
                    type="date"
                    label="Start Date"
                    value={voucherValues.startDate}
                    onChange={(e) =>
                      setVoucherValues((prev) => ({
                        ...prev,
                        startDate: e.target.value,
                      }))
                    }
                  />
                  <TextField
                    type="date"
                    label="End Date"
                    value={voucherValues.endDate}
                    onChange={(e) =>
                      setVoucherValues((prev) => ({
                        ...prev,
                        endDate: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="form-actions">
                  <Button type="submit" variant="primary">
                    CREATE VOUCHER
                  </Button>
                  <Button variant="outline" onClick={closeFormTab}>
                    CANCEL
                  </Button>
                </div>
              </form>
            </>
          )}

          {activeTab === "promotions" && (
            <>
              <div className="form-tab-head">
                <div>
                  <h2>Create New Promotion</h2>
                  <p>Tạo chương trình giảm giá trực tiếp theo biến thể SKU.</p>
                </div>
                <Button size="sm" variant="ghost" onClick={closeFormTab}>
                  ← Quay lại #Khuyến mãi(Main)
                </Button>
              </div>

              <DraftBanner
                hasDraft={hasPromoDraft}
                draftSavedAt={promoDraftSavedAt}
                onClearDraft={() => clearPromoDraft(INITIAL_PROMO_DRAFT)}
              />

              <form onSubmit={handleCreatePromotion} className="form-grid">
                <div className="form-row-2">
                  <TextField
                    label="Promotion Name"
                    value={promoValues.name}
                    onChange={(e) =>
                      setPromoValues((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    required
                  />
                  <TextField
                    label="Description"
                    value={promoValues.description}
                    onChange={(e) =>
                      setPromoValues((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                  />
                </div>

                <AutocompleteField
                  label="Select SKU Variant"
                  options={variantOptions}
                  value={promoValues.variantId}
                  onChange={(val) =>
                    setPromoValues((prev) => ({ ...prev, variantId: val }))
                  }
                  required
                />

                <div className="form-row-2">
                  <div className="ptech-field">
                    <label className="ptech-field__label">Discount Type</label>
                    <select
                      className="ptech-field__input"
                      value={promoValues.discountType}
                      onChange={(e) =>
                        setPromoValues((prev) => ({
                          ...prev,
                          discountType: e.target.value,
                        }))
                      }
                    >
                      <option value="PERCENTAGE">PERCENTAGE (%)</option>
                      <option value="FIXED">FIXED (VNĐ)</option>
                    </select>
                  </div>

                  <TextField
                    type="number"
                    label="Discount Value"
                    value={promoValues.discountValue}
                    onChange={(e) =>
                      setPromoValues((prev) => ({
                        ...prev,
                        discountValue: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="form-row-2">
                  <TextField
                    type="date"
                    label="Start Date"
                    value={promoValues.startDate}
                    onChange={(e) =>
                      setPromoValues((prev) => ({
                        ...prev,
                        startDate: e.target.value,
                      }))
                    }
                  />
                  <TextField
                    type="date"
                    label="End Date"
                    value={promoValues.endDate}
                    onChange={(e) =>
                      setPromoValues((prev) => ({
                        ...prev,
                        endDate: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="form-actions">
                  <Button type="submit" variant="primary">
                    CREATE PROMOTION
                  </Button>
                  <Button variant="outline" onClick={closeFormTab}>
                    CANCEL
                  </Button>
                </div>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default Orders;
