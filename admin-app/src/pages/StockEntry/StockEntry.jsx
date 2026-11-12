import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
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
import { formatCurrency, formatDateTime, shortId } from "../../utils/formatters";
import { applyConditions } from "../../utils/filterConditions";
import { exportRowsToCsv } from "../../utils/exportCsv";
import { validateStockEntryForm } from "../../utils/validators";
import FilterBar from "../../components/common/FilterBar/FilterBar";
import DataTable from "../../components/common/DataTable/DataTable";
import AutocompleteField from "../../components/common/AutocompleteField/AutocompleteField";
import Button from "../../components/common/Button/Button";
import DraftBanner from "../../components/common/DraftBanner/DraftBanner";
import ConflictModal from "../../components/common/ConflictModal/ConflictModal";
import { IconPlus, IconTrash } from "../../components/common/Icons/Icons";
import "./StockEntry.css";

const INITIAL_STOCK_ENTRY_DRAFT = {
  supplierId: "",
  items: [{ variantId: "", quantity: "10", unitCost: "" }],
};

function StockEntry() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isFormTabActive, openFormTab, closeFormTab } = useOutletContext();
  const { user } = useAuth();
  const { suppliers, variants, products, stockEntries } = useAppSelector(
    (state) => state.adminData
  );
  const { showSuccess, showError } = useNotification();

  // Bộ lọc
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSupplierChips, setSelectedSupplierChips] = useState([]);
  const [advConditions, setAdvConditions] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);

  // Form Thêm / Sửa trong Tab mới
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [entryBaseHash, setEntryBaseHash] = useState(null);
  const [entryErrors, setEntryErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [conflictState, setConflictState] = useState(null);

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

  const handleOpenCreateTab = useCallback(
    (prefillSkuId = null) => {
      setEditingEntryId(null);
      setEntryBaseHash(null);
      setEntryErrors({});
      if (prefillSkuId) {
        setFormValues((prev) => ({
          supplierId: prev.supplierId || "",
          items: [{ variantId: prefillSkuId, quantity: "10", unitCost: "" }],
        }));
      }
      openFormTab("#Lập Phiếu nhập kho");
    },
    [openFormTab, setFormValues]
  );

  const handleOpenEditTab = useCallback(
    (entry) => {
      const supId = entry.supplier?.id || entry.supplierId || "";
      const supName =
        entry.supplier?.name || entry.supplierName || shortId(entry.id);
      setEditingEntryId(entry.id);
      setEntryBaseHash(
        computeSnapshotHash(entry, ["supplier", "totalCost", "items"])
      );
      setFormValues({
        supplierId: supId,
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
      openFormTab(`#Phiếu: ${supName.slice(0, 18)}`);
    },
    [openFormTab, setFormValues]
  );

  useEffect(() => {
    const mode = searchParams.get("mode");
    const skuId = searchParams.get("skuId");
    if (mode === "create" || skuId) {
      handleOpenCreateTab(skuId || null);
      if (skuId) {
        const next = new URLSearchParams(searchParams);
        next.delete("skuId");
        setSearchParams(next, { replace: true });
      }
    }
  }, [searchParams, handleOpenCreateTab, setSearchParams]);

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

  const submitStockEntry = async (forceOverwrite = false) => {
    const errors = validateStockEntryForm(formValues);
    if (Object.keys(errors).length > 0) {
      setEntryErrors(errors);
      return;
    }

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
        showSuccess("Đã lập phiếu nhập kho & cộng tồn kho tự động!");
      }

      dispatch(fetchAllAdminData({ silent: true }));
      broadcastAdminMutation({
        summary: "Phiếu nhập kho vừa được cập nhật — tồn kho đã thay đổi",
      });
      clearDraft(INITIAL_STOCK_ENTRY_DRAFT);
      setEditingEntryId(null);
      setEntryBaseHash(null);
      setConflictState(null);
      closeFormTab();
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

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `Xóa ${selectedIds.length} phiếu nhập đã chọn? Tồn kho các mã SKU sẽ được hoàn trả tương ứng.`
      )
    ) {
      return;
    }

    try {
      for (const id of selectedIds) {
        await deleteStockEntry(id);
        dispatch(removeStockEntryLocal(id));
      }
      setSelectedIds([]);
      dispatch(fetchAllAdminData({ silent: true }));
      broadcastAdminMutation({
        summary: `Đã xóa ${selectedIds.length} phiếu nhập kho`,
      });
      showSuccess(`Đã xóa ${selectedIds.length} phiếu nhập kho.`);
    } catch (err) {
      showError(err.message);
    }
  };

  const advancedFields = useMemo(
    () => [
      {
        key: "sku",
        label: "SKU in Entry",
        type: "text",
        placeholder: "ASUS-ROG...",
        getValue: (entry) =>
          (entry.items || [])
            .map((it) => it.sku || variantMap[it.variantId]?.sku || "")
            .join(" "),
      },
      {
        key: "totalCost",
        label: "Total Cost (VNĐ)",
        type: "number",
        placeholder: "50000000",
        getValue: (entry) => Number(entry.totalCost) || 0,
      },
      {
        key: "entryDate",
        label: "Entry Date",
        type: "date",
        getValue: (entry) => entry.entryDate,
      },
      {
        key: "skuCount",
        label: "SKU Lines Count",
        type: "number",
        placeholder: "2",
        getValue: (entry) => entry.items?.length || 0,
      },
    ],
    [variantMap]
  );

  const filteredEntries = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    const base = stockEntries.filter((entry) => {
      const supId = entry.supplier?.id || entry.supplierId;
      const supName = entry.supplier?.name || entry.supplierName || "";
      if (
        selectedSupplierChips.length > 0 &&
        !selectedSupplierChips.includes(supId)
      ) {
        return false;
      }
      if (!q) return true;
      const matchSupplier = normalizeSearchText(supName).includes(q);
      const matchAdmin = normalizeSearchText(
        entry.adminFullName || entry.adminName || ""
      ).includes(q);
      const matchSku = (entry.items || []).some((it) => {
        const sku = it.sku || variantMap[it.variantId]?.sku || "";
        return normalizeSearchText(sku).includes(q);
      });
      return matchSupplier || matchAdmin || matchSku;
    });

    return applyConditions(base, advConditions, advancedFields);
  }, [
    stockEntries,
    selectedSupplierChips,
    searchQuery,
    variantMap,
    advConditions,
    advancedFields,
  ]);

  const columns = useMemo(
    () => [
      {
        key: "supplier",
        title: "Supplier (Nhà cung cấp)",
        width: "24%",
        sortValue: (e) => e.supplier?.name || e.supplierName || "",
        exportValue: (e) => e.supplier?.name || e.supplierName || "",
        render: (e) => (
          <button
            type="button"
            className="text-link"
            onClick={(ev) => {
              ev.stopPropagation();
              handleOpenEditTab(e);
            }}
          >
            {e.supplier?.name || e.supplierName || "Nhà cung cấp"}
          </button>
        ),
      },
      {
        key: "skus",
        title: "SKUs & Quantities",
        width: "34%",
        sortable: false,
        exportValue: (e) =>
          (e.items || [])
            .map(
              (it) =>
                `${it.sku || variantMap[it.variantId]?.sku || "SKU"} x${
                  it.quantity
                }`
            )
            .join("; "),
        render: (e) => (
          <div className="sku-inline-list">
            {(e.items || []).slice(0, 3).map((it) => {
              const sku = it.sku || variantMap[it.variantId]?.sku || "SKU";
              return (
                <span key={it.id || it.variantId} className="sku-chip">
                  <strong className="mono">{sku}</strong> × {it.quantity} (
                  {formatCurrency(it.unitCost)})
                </span>
              );
            })}
            {(e.items?.length || 0) > 3 && (
              <span className="text-muted">+{e.items.length - 3} dòng</span>
            )}
          </div>
        ),
      },
      {
        key: "totalCost",
        title: "Total Cost",
        width: "15%",
        sortValue: (e) => Number(e.totalCost) || 0,
        exportValue: (e) => Number(e.totalCost) || 0,
        render: (e) => <strong>{formatCurrency(e.totalCost)}</strong>,
      },
      {
        key: "entryDate",
        title: "Created On",
        width: "15%",
        sortValue: (e) => e.entryDate || "",
        exportValue: (e) => formatDateTime(e.entryDate),
        render: (e) => formatDateTime(e.entryDate),
      },
      {
        key: "admin",
        title: "Created By",
        width: "12%",
        sortValue: (e) => e.adminFullName || e.adminName || "",
        exportValue: (e) => e.adminFullName || e.adminName || "Admin",
        render: (e) => e.adminFullName || e.adminName || "Super Admin",
      },
    ],
    [handleOpenEditTab, variantMap]
  );

  return (
    <div className="stock-page">
      <ConflictModal
        conflict={conflictState}
        onCancel={() => setConflictState(null)}
        onReloadLatest={async () => {
          if (!conflictState) return;
          const latest = await getStockEntryById(conflictState.id);
          dispatch(upsertStockEntry(latest));
          handleOpenEditTab(latest);
          setConflictState(null);
          showSuccess("Đã nạp phiếu nhập mới nhất từ máy chủ.");
        }}
        onForceOverwrite={() => submitStockEntry(true)}
      />

      {/* CHẾ ĐỘ 1: TAB DANH SÁCH CHÍNH */}
      {!isFormTabActive && (
        <>
          <FilterBar
            searchLabel="Search in Supplier, SKU, Created By columns"
            searchPlaceholder="Search"
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            chipLabel="Supplier"
            chipOptions={suppliers.map((s) => ({
              value: s.id,
              label: s.name,
            }))}
            selectedChips={selectedSupplierChips}
            onChipsChange={setSelectedSupplierChips}
            advancedFields={advancedFields}
            conditions={advConditions}
            onConditionChange={(key, nextVal) =>
              setAdvConditions((prev) => ({ ...prev, [key]: nextVal }))
            }
            onClearConditions={() => setAdvConditions({})}
            onClearAll={() => {
              setSearchQuery("");
              setSelectedSupplierChips([]);
              setAdvConditions({});
            }}
          />

          <DataTable
            columns={columns}
            rows={filteredEntries}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onAdd={() => handleOpenCreateTab()}
            onEditSelected={() => {
              const target = filteredEntries.find(
                (x) => x.id === selectedIds[0]
              );
              if (target) handleOpenEditTab(target);
            }}
            onDeleteSelected={handleDeleteSelected}
            onViewSelected={() => {
              const target = filteredEntries.find(
                (x) => x.id === selectedIds[0]
              );
              if (target) handleOpenEditTab(target);
            }}
            onExportCsv={() =>
              exportRowsToCsv("ptech_stock_entries", columns, filteredEntries)
            }
            emptyText="Chưa có phiếu nhập kho nào phù hợp."
          />
        </>
      )}

      {/* CHẾ ĐỘ 2: TAB MỚI LẬP / SỬA PHIẾU NHẬP KHO */}
      {isFormTabActive && (
        <div className="form-tab-sheet">
          <div className="form-tab-head">
            <div>
              <h2>
                {editingEntryId
                  ? "Edit Stock Entry (Chỉnh sửa Phiếu nhập)"
                  : "Create New Stock Entry (Lập Phiếu nhập kho mới)"}
              </h2>
              <p>
                Tự điền Nhà cung cấp & Mã SKU, tự động cộng tồn kho và tính tổng giá vốn:{" "}
                <strong style={{ color: "var(--c-crimson)" }}>
                  {formatCurrency(calculatedTotalCost)}
                </strong>
              </p>
            </div>
            <Button size="sm" variant="ghost" onClick={closeFormTab}>
              ← Quay lại #Phiếu nhập(Main)
            </Button>
          </div>

          <DraftBanner
            hasDraft={hasDraft}
            draftSavedAt={draftSavedAt}
            onClearDraft={() => clearDraft(INITIAL_STOCK_ENTRY_DRAFT)}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitStockEntry(false);
            }}
            className="form-grid"
            noValidate
          >
            <AutocompleteField
              label="Supplier (Gõ tìm hoặc + Tạo nhanh nhà cung cấp)"
              placeholder="Chọn hoặc tạo nhanh nhà cung cấp..."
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

            <div className="sub-panel">
              <div className="sub-panel__head">
                <div>
                  <h3>Stock Entry Items (Danh sách dòng SKU nhập kho)</h3>
                  <p>
                    Nếu chọn trùng mã SKU ở nhiều dòng, hệ thống tự động cộng gộp số lượng.
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={handleAddRow}>
                  <IconPlus size={12} /> ADD SKU LINE
                </Button>
              </div>

              {entryErrors.items && (
                <p className="ptech-field__error">{entryErrors.items}</p>
              )}

              <div className="stock-lines">
                {(formValues.items || []).map((row, idx) => {
                  const rowSubtotal =
                    (Number(row.quantity) || 0) * (Number(row.unitCost) || 0);
                  return (
                    <div key={idx} className="stock-line">
                      <AutocompleteField
                        label={`SKU Item #${idx + 1}`}
                        placeholder="Gõ mã SKU hoặc tên sản phẩm..."
                        options={variantOptions}
                        value={row.variantId}
                        onChange={(val) =>
                          handleItemChange(idx, "variantId", val)
                        }
                        error={entryErrors[`items.${idx}.variantId`]}
                      />

                      <div className="ptech-field">
                        <label className="ptech-field__label">Quantity</label>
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
                          Unit Cost (VNĐ)
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="25000000"
                          className="ptech-field__input"
                          value={row.unitCost}
                          onChange={(e) =>
                            handleItemChange(idx, "unitCost", e.target.value)
                          }
                        />
                      </div>

                      <div className="stock-line__sub">
                        <span>Subtotal</span>
                        <strong>{formatCurrency(rowSubtotal)}</strong>
                      </div>

                      <button
                        type="button"
                        className="dt-tool-btn"
                        onClick={() => handleRemoveRow(idx)}
                        title="Xóa dòng này"
                      >
                        <IconTrash size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="form-actions">
              <Button type="submit" variant="primary" loading={submitting}>
                {editingEntryId ? "SAVE STOCK ENTRY" : "CREATE STOCK ENTRY"}
              </Button>
              <Button variant="outline" onClick={closeFormTab}>
                CANCEL
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default StockEntry;
