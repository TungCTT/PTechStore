import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  upsertStockEntry,
  removeStockEntryLocal,
  upsertSupplier,
  fetchAllAdminData,
} from "../../redux/slices/adminDataSlice";
import {
  createStockEntry,
  updateStockEntry,
  deleteStockEntry,
  getStockEntryById,
  createSupplier,
} from "../../services/inventoryService";
import { computeSnapshotHash } from "../../services/concurrencyService";
import { broadcastAdminMutation } from "../../hooks/useMultiTabSync";
import useAuth from "../../hooks/useAuth";
import useAutoDraft from "../../hooks/useAutoDraft";
import useNotification from "../../hooks/useNotification";
import { STORAGE_KEYS } from "../../constants/storageKeys";
import { normalizeSearchText } from "../../utils/slugify";
import { formatCurrency, formatDateTime } from "../../utils/formatters";
import { validateStockEntryForm } from "../../utils/validators";
import AutocompleteField from "../../components/common/AutocompleteField/AutocompleteField";
import Button from "../../components/common/Button/Button";
import DraftBanner from "../../components/common/DraftBanner/DraftBanner";
import ConflictModal from "../../components/common/ConflictModal/ConflictModal";
import {
  IconSearch,
  IconPlus,
  IconEdit,
  IconTrash,
} from "../../components/common/Icons/Icons";
import "./StockEntry.css";

const INITIAL_STOCK_ENTRY_DRAFT = {
  supplierId: "",
  items: [{ variantId: "", quantity: "10", unitCost: "" }],
};

function StockEntry() {
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { suppliers, variants, products, stockEntries } = useAppSelector(
    (state) => state.adminData
  );
  const { showSuccess, showError } = useNotification();

  const [editingEntryId, setEditingEntryId] = useState(null);
  const [entryBaseHash, setEntryBaseHash] = useState(null);
  const [entryErrors, setEntryErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [conflictState, setConflictState] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterSupplierId, setFilterSupplierId] = useState("");

  const {
    values: formValues,
    setValues: setFormValues,
    hasDraft,
    draftSavedAt,
    clearDraft,
  } = useAutoDraft(
    editingEntryId
      ? `${STORAGE_KEYS.DRAFT_PREFIX}stock_entry_${editingEntryId}`
      : `${STORAGE_KEYS.DRAFT_PREFIX}stock_entry_new`,
    INITIAL_STOCK_ENTRY_DRAFT
  );

  const productMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [products]);

  const variantMap = useMemo(() => {
    const map = {};
    variants.forEach((v) => {
      map[v.id] = v;
    });
    return map;
  }, [variants]);

  // Pre-fill SKU if navigated from Dashboard Low Stock table (?skuId=...)
  const prefillSkuId = searchParams.get("skuId");
  useEffect(() => {
    if (prefillSkuId && !editingEntryId) {
      setFormValues((prev) => {
        const alreadyHas = prev.items?.some(
          (it) => it.variantId === prefillSkuId
        );
        if (alreadyHas) return prev;
        const firstEmptyIdx = (prev.items || []).findIndex(
          (it) => !it.variantId
        );
        if (firstEmptyIdx >= 0) {
          const nextItems = [...prev.items];
          nextItems[firstEmptyIdx] = {
            ...nextItems[firstEmptyIdx],
            variantId: prefillSkuId,
          };
          return { ...prev, items: nextItems };
        }
        return {
          ...prev,
          items: [
            ...(prev.items || []),
            { variantId: prefillSkuId, quantity: "10", unitCost: "" },
          ],
        };
      });
    }
  }, [prefillSkuId, editingEntryId, setFormValues]);

  const supplierOptions = useMemo(
    () =>
      suppliers.map((s) => ({
        value: s.id,
        label: s.name,
        subLabel: s.contactInfo || s.address || "Nhà cung cấp Ptech",
      })),
    [suppliers]
  );

  const variantOptions = useMemo(
    () =>
      variants.map((v) => {
        const prod = productMap[v.productId];
        return {
          value: v.id,
          label: `${v.sku} — ${prod?.name || "Sản phẩm"}`,
          badge: `Tồn: ${v.stock}`,
          subLabel: `Giá bán hiện tại: ${formatCurrency(v.price)}`,
        };
      }),
    [variants, productMap]
  );

  const handleQuickCreateSupplier = async (name) => {
    try {
      const created = await createSupplier({
        name,
        contactInfo: "",
        address: "",
      });
      dispatch(upsertSupplier(created));
      broadcastAdminMutation({
        summary: `Nhà cung cấp "${created.name}" vừa được tạo nhanh`,
      });
      showSuccess(`Đã tạo nhanh nhà cung cấp "${created.name}".`);
      return { value: created.id, label: created.name };
    } catch (err) {
      showError(err.message);
      return null;
    }
  };

  const calculatedTotalCost = useMemo(() => {
    return (formValues.items || []).reduce((sum, item) => {
      const qty = Number(item.quantity) || 0;
      const cost = Number(item.unitCost) || 0;
      return sum + qty * cost;
    }, 0);
  }, [formValues.items]);

  const handleItemChange = (index, field, value) => {
    setFormValues((prev) => {
      const nextItems = [...(prev.items || [])];
      nextItems[index] = { ...nextItems[index], [field]: value };
      return { ...prev, items: nextItems };
    });
    setEntryErrors({});
  };

  const handleAddRow = () => {
    setFormValues((prev) => ({
      ...prev,
      items: [
        ...(prev.items || []),
        { variantId: "", quantity: "10", unitCost: "" },
      ],
    }));
  };

  const handleRemoveRow = (index) => {
    setFormValues((prev) => {
      const nextItems = (prev.items || []).filter((_, i) => i !== index);
      return {
        ...prev,
        items:
          nextItems.length > 0
            ? nextItems
            : [{ variantId: "", quantity: "10", unitCost: "" }],
      };
    });
  };

  const handleStartEditEntry = (entry) => {
    setEditingEntryId(entry.id);
    setEntryBaseHash(
      computeSnapshotHash(entry, ["supplierId", "totalCost", "items"])
    );
    setFormValues({
      supplierId: entry.supplierId || "",
      items:
        Array.isArray(entry.items) && entry.items.length > 0
          ? entry.items.map((it) => ({
              variantId: it.variantId || "",
              quantity: String(it.quantity ?? 1),
              unitCost: String(it.unitCost ?? 0),
            }))
          : [{ variantId: "", quantity: "10", unitCost: "" }],
    });
    setEntryErrors({});
  };

  const handleResetForm = () => {
    clearDraft(INITIAL_STOCK_ENTRY_DRAFT);
    setEditingEntryId(null);
    setEntryBaseHash(null);
    setEntryErrors({});
  };

  const submitStockEntry = async (forceOverwrite = false) => {
    const errors = validateStockEntryForm(formValues);
    if (Object.keys(errors).length > 0) {
      setEntryErrors(errors);
      return;
    }

    // Merge duplicate variantIds in the same form so stock entry is clean
    const mergedMap = new Map();
    (formValues.items || []).forEach((it) => {
      if (!it.variantId) return;
      const existing = mergedMap.get(it.variantId);
      if (existing) {
        existing.quantity += Number(it.quantity) || 0;
        existing.unitCost = Number(it.unitCost) || existing.unitCost;
      } else {
        mergedMap.set(it.variantId, {
          variantId: it.variantId,
          quantity: Number(it.quantity) || 1,
          unitCost: Number(it.unitCost) || 0,
        });
      }
    });

    const payload = {
      supplierId: formValues.supplierId,
      adminId: user?.id || null,
      items: Array.from(mergedMap.values()),
    };

    try {
      setSubmitting(true);
      if (editingEntryId) {
        const updated = await updateStockEntry(editingEntryId, payload, {
          baseHash: entryBaseHash,
          forceOverwrite,
        });
        dispatch(upsertStockEntry(updated));
        showSuccess("Đã cập nhật phiếu nhập kho & đồng bộ tồn kho.");
      } else {
        const created = await createStockEntry(payload);
        dispatch(upsertStockEntry(created));
        showSuccess("Đã tạo phiếu nhập kho & cộng tồn kho tự động!");
      }

      // Refresh master data in background so variant stocks reflect the backend transaction
      dispatch(fetchAllAdminData({ silent: true }));
      broadcastAdminMutation({
        summary: "Phiếu nhập kho vừa được cập nhật — tồn kho đã thay đổi",
      });
      handleResetForm();
      setConflictState(null);
    } catch (err) {
      if (err.isConflict) {
        setConflictState({
          id: editingEntryId,
          latestServerData: err.latestServerData,
          localDraftData: payload,
        });
      } else {
        showError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (entry) => {
    if (
      !window.confirm(
        `Xóa phiếu nhập kho của "${entry.supplierName}"? Tồn kho các mã SKU trong phiếu sẽ được hoàn trả tương ứng.`
      )
    ) {
      return;
    }
    try {
      await deleteStockEntry(entry.id);
      dispatch(removeStockEntryLocal(entry.id));
      dispatch(fetchAllAdminData({ silent: true }));
      broadcastAdminMutation({
        summary: "Một phiếu nhập kho vừa bị xóa",
      });
      showSuccess("Đã xóa phiếu nhập kho.");
    } catch (err) {
      showError(err.message);
    }
  };

  const filteredEntries = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return stockEntries.filter((entry) => {
      if (filterSupplierId && entry.supplierId !== filterSupplierId) {
        return false;
      }
      if (!q) return true;
      const matchSupplier = normalizeSearchText(
        entry.supplierName || ""
      ).includes(q);
      const matchSku = (entry.items || []).some((it) => {
        const v = variantMap[it.variantId];
        return normalizeSearchText(v?.sku || "").includes(q);
      });
      return matchSupplier || matchSku;
    });
  }, [stockEntries, filterSupplierId, searchQuery, variantMap]);

  return (
    <div className="stock-entry-page">
      <ConflictModal
        conflict={conflictState}
        onCancel={() => setConflictState(null)}
        onReloadLatest={async () => {
          if (!conflictState) return;
          const latest = await getStockEntryById(conflictState.id);
          dispatch(upsertStockEntry(latest));
          handleStartEditEntry(latest);
          setConflictState(null);
          showSuccess("Đã nạp phiếu nhập mới nhất từ máy chủ.");
        }}
        onForceOverwrite={() => submitStockEntry(true)}
      />

      <div className="stock-entry-header">
        <div>
          <h1>Quản lý Nhập kho & Giá vốn (Stock Entries)</h1>
          <p>
            Tự điền Nhà cung cấp & Mã SKU, tự động tính tổng tiền, lưu nháp khi mất mạng và đồng bộ tồn kho tức thì.
          </p>
        </div>
        {editingEntryId && (
          <Button variant="outline" onClick={handleResetForm}>
            + Tạo phiếu nhập mới
          </Button>
        )}
      </div>

      <div className="stock-entry-grid">
        {/* Left: Stock Entry Builder */}
        <section className="stock-entry-form-card">
          <div className="stock-entry-form-card__head">
            <h2>
              {editingEntryId
                ? "Chỉnh sửa Phiếu nhập kho"
                : "Lập Phiếu nhập kho mới"}
            </h2>
            <span className="total-cost-Readout">
              Tổng tiền: <strong>{formatCurrency(calculatedTotalCost)}</strong>
            </span>
          </div>

          <DraftBanner
            hasDraft={hasDraft}
            draftSavedAt={draftSavedAt}
            onClearDraft={handleResetForm}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitStockEntry(false);
            }}
            className="stock-entry-form"
            noValidate
          >
            <AutocompleteField
              label="Nhà cung cấp (Có thể tạo nhanh)"
              placeholder="Gõ tìm hoặc tạo nhanh nhà cung cấp..."
              options={supplierOptions}
              value={formValues.supplierId}
              onChange={(val) => {
                setFormValues((prev) => ({ ...prev, supplierId: val }));
                setEntryErrors((prev) => ({ ...prev, supplierId: "" }));
              }}
              onQuickCreate={handleQuickCreateSupplier}
              quickCreateLabel="Tạo nhà cung cấp"
              error={entryErrors.supplierId}
              required
            />

            <div className="stock-items-section">
              <div className="stock-items-section__head">
                <span>Danh sách mặt hàng (SKU) nhập kho</span>
                <Button size="sm" variant="outline" onClick={handleAddRow}>
                  <IconPlus size={14} /> Thêm dòng SKU
                </Button>
              </div>

              {entryErrors.items && (
                <p className="ptech-field__error">{entryErrors.items}</p>
              )}

              <div className="stock-item-rows">
                {(formValues.items || []).map((row, idx) => {
                  const rowSubtotal =
                    (Number(row.quantity) || 0) * (Number(row.unitCost) || 0);
                  return (
                    <div key={idx} className="stock-item-row">
                      <div className="stock-item-row__sku">
                        <AutocompleteField
                          label={`Mặt hàng #${idx + 1}`}
                          placeholder="Gõ tìm mã SKU hoặc tên sản phẩm..."
                          options={variantOptions}
                          value={row.variantId}
                          onChange={(val) =>
                            handleItemChange(idx, "variantId", val)
                          }
                          error={entryErrors[`items.${idx}.variantId`]}
                        />
                      </div>

                      <div className="stock-item-row__numbers">
                        <div className="ptech-field">
                          <label className="ptech-field__label">Số lượng</label>
                          <input
                            type="number"
                            min="1"
                            className="ptech-field__input"
                            value={row.quantity}
                            onChange={(e) =>
                              handleItemChange(idx, "quantity", e.target.value)
                            }
                          />
                        </div>

                        <div className="ptech-field">
                          <label className="ptech-field__label">
                            Đơn giá nhập (VNĐ)
                          </label>
                          <input
                            type="number"
                            min="0"
                            placeholder="VD: 25000000"
                            className="ptech-field__input"
                            value={row.unitCost}
                            onChange={(e) =>
                              handleItemChange(idx, "unitCost", e.target.value)
                            }
                          />
                        </div>

                        <div className="stock-item-row__subtotal">
                          <span>Thành tiền</span>
                          <strong>{formatCurrency(rowSubtotal)}</strong>
                        </div>

                        <button
                          type="button"
                          className="row-action-btn is-danger"
                          onClick={() => handleRemoveRow(idx)}
                          title="Xóa dòng này"
                        >
                          <IconTrash size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="stock-entry-form__footer">
              <div className="stock-entry-total-summary">
                <span>Tổng giá trị phiếu nhập:</span>
                <strong>{formatCurrency(calculatedTotalCost)}</strong>
              </div>
              <div className="stock-entry-form__btns">
                {editingEntryId && (
                  <Button variant="outline" onClick={handleResetForm}>
                    Hủy sửa
                  </Button>
                )}
                <Button type="submit" variant="primary" loading={submitting}>
                  {editingEntryId
                    ? "Lưu cập nhật phiếu nhập"
                    : "Hoàn tất & Nhập kho ngay"}
                </Button>
              </div>
            </div>
          </form>
        </section>

        {/* Right: Stock Entries History */}
        <section className="stock-entry-history-card">
          <div className="stock-history-filters">
            <div className="cat-brand-search">
              <IconSearch size={17} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo nhà cung cấp hoặc mã SKU..."
              />
            </div>

            <select
              className="supplier-filter-select"
              value={filterSupplierId}
              onChange={(e) => setFilterSupplierId(e.target.value)}
            >
              <option value="">Tất cả nhà cung cấp</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="cat-brand-empty">
              Chưa có phiếu nhập kho nào phù hợp.
            </div>
          ) : (
            <div className="stock-history-list">
              {filteredEntries.map((entry) => (
                <div key={entry.id} className="stock-history-item">
                  <div className="stock-history-item__top">
                    <div>
                      <strong>{entry.supplierName || "Nhà cung cấp"}</strong>
                      <span className="stock-history-date">
                        {formatDateTime(entry.entryDate)} • Người lập:{" "}
                        {entry.adminName || "Admin"}
                      </span>
                    </div>
                    <div className="stock-history-item__right">
                      <strong className="stock-history-cost">
                        {formatCurrency(entry.totalCost)}
                      </strong>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="row-action-btn"
                          onClick={() => handleStartEditEntry(entry)}
                        >
                          <IconEdit size={14} /> Sửa
                        </button>
                        <button
                          type="button"
                          className="row-action-btn is-danger"
                          onClick={() => handleDeleteEntry(entry)}
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="stock-history-items-chips">
                    {(entry.items || []).map((it) => {
                      const v = variantMap[it.variantId];
                      return (
                        <span key={it.id || it.variantId} className="mini-sku-tag">
                          <strong>{v?.sku || "SKU"}</strong> × {it.quantity} (Giá nhập:{" "}
                          {formatCurrency(it.unitCost)})
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default StockEntry;
