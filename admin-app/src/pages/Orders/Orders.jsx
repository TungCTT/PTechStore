import React, { useState, useMemo } from "react";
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
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from "../../utils/formatters";
import TextField from "../../components/common/TextField/TextField";
import AutocompleteField from "../../components/common/AutocompleteField/AutocompleteField";
import Button from "../../components/common/Button/Button";
import DraftBanner from "../../components/common/DraftBanner/DraftBanner";
import ConflictModal from "../../components/common/ConflictModal/ConflictModal";
import {
  IconSearch,
  IconPlus,
  IconTrash,
} from "../../components/common/Icons/Icons";
import "./Orders.css";

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPING",
  "DELIVERED",
  "CANCELLED",
];

const PAYMENT_STATUSES = ["UNPAID", "PAID", "FAILED", "REFUNDED"];

const INITIAL_VOUCHER_DRAFT = {
  code: "",
  type: "FIXED",
  value: "100000",
  minOrderValue: "1000000",
  maxDiscount: "200000",
  usageLimit: "50",
  startDate: "2026-01-01T00:00:00",
  endDate: "2026-12-31T23:59:59",
  isActive: true,
};

const INITIAL_PROMO_DRAFT = {
  name: "",
  description: "",
  startDate: "2026-01-01T00:00:00",
  endDate: "2026-12-31T23:59:59",
  variantId: "",
  discountType: "PERCENTAGE",
  discountValue: "10",
};

function Orders() {
  const dispatch = useAppDispatch();
  const { orders, vouchers, promotions, variants, products } = useAppSelector(
    (state) => state.adminData
  );
  const { showSuccess, showError } = useNotification();

  const [activeTab, setActiveTab] = useState("orders"); // "orders" | "vouchers" | "promotions"
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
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

  const filteredOrders = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        normalizeSearchText(o.orderCode || "").includes(q) ||
        normalizeSearchText(o.recipientName || "").includes(q) ||
        normalizeSearchText(o.recipientPhone || "").includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const handleUpdateOrderStatus = async (
    order,
    nextStatus,
    nextPaymentStatus,
    forceOverwrite = false
  ) => {
    const baseHash = computeSnapshotHash(order, ["status", "paymentStatus"]);
    const payload = {
      status: nextStatus || order.status,
      paymentStatus: nextPaymentStatus || order.paymentStatus,
    };

    try {
      const updated = await updateOrderStatus(order.id, payload, {
        baseHash,
        forceOverwrite,
      });
      dispatch(upsertOrder(updated));
      if (payload.status === "CANCELLED") {
        // Refresh variant stocks when an order is cancelled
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
  };

  // Duplicate voucher code check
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
    } catch (err) {
      showError(err.message);
    }
  };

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
            true
          );
        }}
      />

      <div className="cat-brand-header">
        <div>
          <h1>Quản lý Đơn hàng, Voucher & Khuyến mãi</h1>
          <p>
            Cập nhật trạng thái đơn hàng 1 bước, kiểm tra xung đột nhiều người duyệt và tạo nhanh mã giảm giá.
          </p>
        </div>

        <div className="cat-brand-tabs">
          <button
            type="button"
            className={`cat-brand-tab ${
              activeTab === "orders" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("orders")}
          >
            Đơn hàng ({orders.length})
          </button>
          <button
            type="button"
            className={`cat-brand-tab ${
              activeTab === "vouchers" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("vouchers")}
          >
            Voucher ({vouchers.length})
          </button>
          <button
            type="button"
            className={`cat-brand-tab ${
              activeTab === "promotions" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("promotions")}
          >
            Khuyến mãi ({promotions.length})
          </button>
        </div>
      </div>

      {activeTab === "orders" && (
        <section className="orders-panel-card">
          <div className="orders-toolbar">
            <div className="cat-brand-search">
              <IconSearch size={17} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo mã đơn hàng, tên người nhận, số điện thoại..."
              />
            </div>

            <div className="order-status-pills">
              {["ALL", ...ORDER_STATUSES].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`status-filter-btn ${
                    statusFilter === st ? "is-active" : ""
                  }`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === "ALL" ? "Tất cả" : getOrderStatusMeta(st).label}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="cat-brand-empty">
              Không có đơn hàng nào khớp bộ lọc.
            </div>
          ) : (
            <div className="orders-table-wrap">
              <table className="cat-brand-table">
                <thead>
                  <tr>
                    <th>Mã đơn / Ngày đặt</th>
                    <th>Khách hàng</th>
                    <th>Tổng thanh toán</th>
                    <th>Trạng thái đơn</th>
                    <th>Thanh toán</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => {
                    const stMeta = getOrderStatusMeta(o.status);
                    const payMeta = getPaymentStatusMeta(o.paymentStatus);
                    return (
                      <tr key={o.id}>
                        <td>
                          <strong>#{o.orderCode}</strong>
                          <div className="order-sub-date">
                            {formatDateTime(o.orderDate)}
                          </div>
                        </td>
                        <td>
                          <strong>{o.recipientName}</strong>
                          <div className="order-sub-date">
                            {o.recipientPhone} • {o.shippingAddress}
                          </div>
                        </td>
                        <td>
                          <strong>{formatCurrency(o.totalAmount)}</strong>
                          <div className="order-sub-date">
                            {o.paymentMethod} • {o.items?.length || 0} SP
                          </div>
                        </td>
                        <td>
                          <select
                            className={`order-inline-select tone-${stMeta.tone}`}
                            value={o.status}
                            onChange={(e) =>
                              handleUpdateOrderStatus(
                                o,
                                e.target.value,
                                o.paymentStatus
                              )
                            }
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {getOrderStatusMeta(st).label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            className={`order-inline-select tone-${payMeta.tone}`}
                            value={o.paymentStatus}
                            onChange={(e) =>
                              handleUpdateOrderStatus(
                                o,
                                o.status,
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
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "vouchers" && (
        <div className="cat-brand-grid">
          <section className="cat-brand-form-card">
            <h2>Tạo Mã giảm giá (Voucher)</h2>
            <DraftBanner
              hasDraft={hasVoucherDraft}
              draftSavedAt={voucherDraftSavedAt}
              onClearDraft={() => clearVoucherDraft(INITIAL_VOUCHER_DRAFT)}
            />
            <form onSubmit={handleCreateVoucher} className="cat-brand-form">
              <TextField
                label="Mã Voucher (In hoa)"
                placeholder="VD: PTECH500K"
                value={voucherValues.code}
                onChange={(e) =>
                  setVoucherValues((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                error={
                  duplicateVoucher ? "Mã giảm giá (Voucher) đã tồn tại" : ""
                }
                required
              />

              <div className="product-form__row-2">
                <div className="ptech-field">
                  <label className="ptech-field__label">Loại giảm giá</label>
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
                    <option value="FIXED">Giảm tiền cố định (FIXED)</option>
                    <option value="PERCENTAGE">Giảm theo % (PERCENTAGE)</option>
                  </select>
                </div>

                <TextField
                  type="number"
                  label="Giá trị giảm"
                  value={voucherValues.value}
                  onChange={(e) =>
                    setVoucherValues((prev) => ({
                      ...prev,
                      value: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="product-form__row-2">
                <TextField
                  type="number"
                  label="Đơn tối thiểu (VNĐ)"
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
                  label="Số lượt dùng tối đa"
                  value={voucherValues.usageLimit}
                  onChange={(e) =>
                    setVoucherValues((prev) => ({
                      ...prev,
                      usageLimit: e.target.value,
                    }))
                  }
                />
              </div>

              <Button type="submit" variant="primary" fullWidth>
                <IconPlus size={16} /> Tạo mã Voucher
              </Button>
            </form>
          </section>

          <section className="cat-brand-list-card">
            <h3>Danh sách Voucher ({vouchers.length})</h3>
            <div className="cat-brand-table-wrap">
              <table className="cat-brand-table">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Mức giảm</th>
                    <th>Đã dùng</th>
                    <th style={{ textAlign: "right" }}>Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  {vouchers.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <span className="sku-code-pill">{v.code}</span>
                      </td>
                      <td>
                        {v.type === "PERCENTAGE"
                          ? `${v.value}%`
                          : formatCurrency(v.value)}
                      </td>
                      <td>
                        {v.usedCount || 0} / {v.usageLimit}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="row-action-btn is-danger"
                          onClick={async () => {
                            await deleteVoucher(v.id);
                            dispatch(removeVoucherLocal(v.id));
                            showSuccess("Đã xóa Voucher.");
                          }}
                        >
                          <IconTrash size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {activeTab === "promotions" && (
        <div className="cat-brand-grid">
          <section className="cat-brand-form-card">
            <h2>Tạo Chương trình Khuyến mãi SKU</h2>
            <DraftBanner
              hasDraft={hasPromoDraft}
              draftSavedAt={promoDraftSavedAt}
              onClearDraft={() => clearPromoDraft(INITIAL_PROMO_DRAFT)}
            />
            <form onSubmit={handleCreatePromotion} className="cat-brand-form">
              <TextField
                label="Tên chương trình"
                placeholder="VD: Đại tiệc Laptop Back to School"
                value={promoValues.name}
                onChange={(e) =>
                  setPromoValues((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />

              <AutocompleteField
                label="Chọn biến thể SKU áp dụng"
                options={variantOptions}
                value={promoValues.variantId}
                onChange={(val) =>
                  setPromoValues((prev) => ({ ...prev, variantId: val }))
                }
                required
              />

              <div className="product-form__row-2">
                <div className="ptech-field">
                  <label className="ptech-field__label">Hình thức</label>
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
                    <option value="PERCENTAGE">Giảm %</option>
                    <option value="FIXED">Giảm số tiền (VNĐ)</option>
                  </select>
                </div>

                <TextField
                  type="number"
                  label="Giá trị giảm"
                  value={promoValues.discountValue}
                  onChange={(e) =>
                    setPromoValues((prev) => ({
                      ...prev,
                      discountValue: e.target.value,
                    }))
                  }
                />
              </div>

              <Button type="submit" variant="primary" fullWidth>
                <IconPlus size={16} /> Tạo khuyến mãi
              </Button>
            </form>
          </section>

          <section className="cat-brand-list-card">
            <h3>Chương trình Khuyến mãi ({promotions.length})</h3>
            <div className="cat-brand-table-wrap">
              <table className="cat-brand-table">
                <thead>
                  <tr>
                    <th>Tên chương trình</th>
                    <th>Số SKU</th>
                    <th style={{ textAlign: "right" }}>Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  {promotions.map((pr) => (
                    <tr key={pr.id}>
                      <td>
                        <strong>{pr.name}</strong>
                      </td>
                      <td>{pr.items?.length || 0} SKU</td>
                      <td style={{ textAlign: "right" }}>
                        <button
                          type="button"
                          className="row-action-btn is-danger"
                          onClick={async () => {
                            await deletePromotion(pr.id);
                            dispatch(removePromotionLocal(pr.id));
                            showSuccess("Đã xóa khuyến mãi.");
                          }}
                        >
                          <IconTrash size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Orders;
