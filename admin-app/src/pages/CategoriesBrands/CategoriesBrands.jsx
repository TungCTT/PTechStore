import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  upsertCategory,
  removeCategoryLocal,
  upsertBrand,
  removeBrandLocal,
  upsertSupplier,
  removeSupplierLocal,
} from "../../redux/slices/adminDataSlice";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryById,
  createBrand,
  updateBrand,
  deleteBrand,
  getBrandById,
} from "../../services/catalogService";
import {
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierById,
} from "../../services/inventoryService";
import { computeSnapshotHash } from "../../services/concurrencyService";
import { broadcastAdminMutation } from "../../hooks/useMultiTabSync";
import useAutoDraft from "../../hooks/useAutoDraft";
import useNotification from "../../hooks/useNotification";
import { STORAGE_KEYS } from "../../constants/storageKeys";
import { slugify, normalizeSearchText } from "../../utils/slugify";
import { applyConditions } from "../../utils/filterConditions";
import { exportRowsToCsv } from "../../utils/exportCsv";
import {
  validateCategoryForm,
  validateBrandForm,
  validateSupplierForm,
} from "../../utils/validators";
import FilterBar from "../../components/common/FilterBar/FilterBar";
import DataTable from "../../components/common/DataTable/DataTable";
import TextField from "../../components/common/TextField/TextField";
import Button from "../../components/common/Button/Button";
import DraftBanner from "../../components/common/DraftBanner/DraftBanner";
import ConflictModal from "../../components/common/ConflictModal/ConflictModal";
import "./CategoriesBrands.css";

const INITIAL_CATEGORY = { name: "", slug: "" };
const INITIAL_BRAND = { name: "", slug: "", logoUrl: "" };
const INITIAL_SUPPLIER = { name: "", contactInfo: "", address: "" };

function CategoriesBrands() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isFormTabActive, openFormTab, closeFormTab } = useOutletContext();
  const { categories, brands, suppliers, products } = useAppSelector(
    (state) => state.adminData
  );
  const { showSuccess, showError } = useNotification();

  const sectionFromUrl = searchParams.get("section") || "categories";
  const [activeTab, setActiveTab] = useState(sectionFromUrl);

  useEffect(() => {
    const sec = searchParams.get("section") || "categories";
    setActiveTab(sec);
    setSelectedIds([]);
  }, [searchParams]);

  const handleSwitchSection = (sec) => {
    closeFormTab();
    setSearchParams({ section: sec });
  };

  // Bộ lọc
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyWithProducts, setOnlyWithProducts] = useState(false);
  const [advConditions, setAdvConditions] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [conflictState, setConflictState] = useState(null);

  // Category Form + AutoDraft
  const [editingCatId, setEditingCatId] = useState(null);
  const [catBaseHash, setCatBaseHash] = useState(null);
  const [catErrors, setCatErrors] = useState({});
  const {
    values: catValues,
    setValues: setCatValues,
    hasDraft: hasCatDraft,
    draftSavedAt: catDraftSavedAt,
    clearDraft: clearCatDraft,
  } = useAutoDraft(
    editingCatId
      ? `${STORAGE_KEYS.DRAFT_PREFIX}category_${editingCatId}`
      : `${STORAGE_KEYS.DRAFT_PREFIX}category_new`,
    INITIAL_CATEGORY
  );

  // Brand Form + AutoDraft
  const [editingBrandId, setEditingBrandId] = useState(null);
  const [brandBaseHash, setBrandBaseHash] = useState(null);
  const [brandErrors, setBrandErrors] = useState({});
  const {
    values: brandValues,
    setValues: setBrandValues,
    hasDraft: hasBrandDraft,
    draftSavedAt: brandDraftSavedAt,
    clearDraft: clearBrandDraft,
  } = useAutoDraft(
    editingBrandId
      ? `${STORAGE_KEYS.DRAFT_PREFIX}brand_${editingBrandId}`
      : `${STORAGE_KEYS.DRAFT_PREFIX}brand_new`,
    INITIAL_BRAND
  );

  // Supplier Form + AutoDraft
  const [editingSupId, setEditingSupId] = useState(null);
  const [supBaseHash, setSupBaseHash] = useState(null);
  const [supErrors, setSupErrors] = useState({});
  const {
    values: supValues,
    setValues: setSupValues,
    hasDraft: hasSupDraft,
    draftSavedAt: supDraftSavedAt,
    clearDraft: clearSupDraft,
  } = useAutoDraft(
    editingSupId
      ? `${STORAGE_KEYS.DRAFT_PREFIX}supplier_${editingSupId}`
      : `${STORAGE_KEYS.DRAFT_PREFIX}supplier_new`,
    INITIAL_SUPPLIER
  );

  // Đếm số sản phẩm theo Danh mục & Thương hiệu
  const productCountByCat = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      const cId = p.category?.id;
      if (cId) map[cId] = (map[cId] || 0) + 1;
    });
    return map;
  }, [products]);

  const productCountByBrand = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      const bId = p.brand?.id;
      if (bId) map[bId] = (map[bId] || 0) + 1;
    });
    return map;
  }, [products]);

  // Mở Tab Tạo mới / Chỉnh sửa
  const handleOpenCreate = useCallback(() => {
    if (activeTab === "categories") {
      setEditingCatId(null);
      setCatBaseHash(null);
      setCatErrors({});
      openFormTab("#Thêm Danh mục");
    } else if (activeTab === "brands") {
      setEditingBrandId(null);
      setBrandBaseHash(null);
      setBrandErrors({});
      openFormTab("#Thêm Thương hiệu");
    } else {
      setEditingSupId(null);
      setSupBaseHash(null);
      setSupErrors({});
      openFormTab("#Thêm Nhà cung cấp");
    }
  }, [activeTab, openFormTab]);

  const handleOpenEdit = useCallback(
    (item) => {
      if (activeTab === "categories") {
        setEditingCatId(item.id);
        setCatBaseHash(computeSnapshotHash(item, ["name", "slug"]));
        setCatValues({ name: item.name || "", slug: item.slug || "" });
        setCatErrors({});
        openFormTab(`#${item.name.slice(0, 20)}`);
      } else if (activeTab === "brands") {
        setEditingBrandId(item.id);
        setBrandBaseHash(
          computeSnapshotHash(item, ["name", "slug", "logoUrl"])
        );
        setBrandValues({
          name: item.name || "",
          slug: item.slug || "",
          logoUrl: item.logoUrl || "",
        });
        setBrandErrors({});
        openFormTab(`#${item.name.slice(0, 20)}`);
      } else {
        setEditingSupId(item.id);
        setSupBaseHash(
          computeSnapshotHash(item, ["name", "contactInfo", "address"])
        );
        setSupValues({
          name: item.name || "",
          contactInfo: item.contactInfo || "",
          address: item.address || "",
        });
        setSupErrors({});
        openFormTab(`#${item.name.slice(0, 20)}`);
      }
    },
    [activeTab, openFormTab, setBrandValues, setCatValues, setSupValues]
  );

  // Cảnh báo bản ghi tương tự khi gõ
  const similarExistingItems = useMemo(() => {
    if (activeTab === "categories") {
      const q = normalizeSearchText(catValues.name);
      if (!q || q.length < 2) return [];
      return categories
        .filter(
          (c) =>
            c.id !== editingCatId &&
            (normalizeSearchText(c.name).includes(q) ||
              normalizeSearchText(c.slug).includes(slugify(catValues.name)))
        )
        .slice(0, 4);
    }
    if (activeTab === "brands") {
      const q = normalizeSearchText(brandValues.name);
      if (!q || q.length < 2) return [];
      return brands
        .filter(
          (b) =>
            b.id !== editingBrandId &&
            (normalizeSearchText(b.name).includes(q) ||
              normalizeSearchText(b.slug).includes(slugify(brandValues.name)))
        )
        .slice(0, 4);
    }
    const q = normalizeSearchText(supValues.name);
    if (!q || q.length < 2) return [];
    return suppliers
      .filter(
        (s) =>
          s.id !== editingSupId && normalizeSearchText(s.name).includes(q)
      )
      .slice(0, 4);
  }, [
    activeTab,
    catValues.name,
    brandValues.name,
    supValues.name,
    categories,
    brands,
    suppliers,
    editingCatId,
    editingBrandId,
    editingSupId,
  ]);

  const advancedFields = useMemo(() => {
    if (activeTab === "suppliers") {
      return [
        {
          key: "name",
          label: "Supplier Name",
          type: "text",
          placeholder: "FPT, Digiworld...",
          getValue: (r) => r.name || "",
        },
        {
          key: "address",
          label: "Address",
          type: "text",
          placeholder: "TP. Hồ Chí Minh, Hà Nội...",
          getValue: (r) => r.address || "",
        },
      ];
    }
    return [
      {
        key: "name",
        label: "Name",
        type: "text",
        placeholder: "Laptop, ASUS...",
        getValue: (r) => r.name || "",
      },
      {
        key: "slug",
        label: "Slug",
        type: "text",
        placeholder: "laptop-gaming...",
        getValue: (r) => r.slug || "",
      },
    ];
  }, [activeTab]);

  const filteredList = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    const source =
      activeTab === "categories"
        ? categories
        : activeTab === "brands"
        ? brands
        : suppliers;

    const base = source.filter((item) => {
      if (onlyWithProducts && activeTab !== "suppliers") {
        const cnt =
          activeTab === "categories"
            ? productCountByCat[item.id] || 0
            : productCountByBrand[item.id] || 0;
        if (cnt <= 0) return false;
      }
      if (!q) return true;
      return (
        normalizeSearchText(item.name).includes(q) ||
        normalizeSearchText(item.slug || "").includes(q) ||
        normalizeSearchText(item.contactInfo || "").includes(q) ||
        normalizeSearchText(item.address || "").includes(q)
      );
    });

    return applyConditions(base, advConditions, advancedFields);
  }, [
    activeTab,
    categories,
    brands,
    suppliers,
    onlyWithProducts,
    productCountByCat,
    productCountByBrand,
    searchQuery,
    advConditions,
    advancedFields,
  ]);

  // Submit Handlers
  const submitCategory = async (forceOverwrite = false) => {
    const payload = {
      name: catValues.name.trim(),
      slug: (catValues.slug || slugify(catValues.name)).trim(),
    };
    const errors = validateCategoryForm(payload, categories, editingCatId);
    if (Object.keys(errors).length > 0) {
      setCatErrors(errors);
      return;
    }

    try {
      setSubmitting(true);
      if (editingCatId) {
        const updated = await updateCategory(editingCatId, payload, {
          baseHash: catBaseHash,
          forceOverwrite,
        });
        dispatch(upsertCategory(updated));
        broadcastAdminMutation({
          summary: `Danh mục "${updated.name}" vừa được cập nhật`,
        });
        showSuccess(`Đã cập nhật danh mục "${updated.name}".`);
      } else {
        const created = await createCategory(payload);
        dispatch(upsertCategory(created));
        broadcastAdminMutation({
          summary: `Danh mục mới "${created.name}" vừa được tạo`,
        });
        showSuccess(`Đã thêm danh mục "${created.name}".`);
      }
      clearCatDraft(INITIAL_CATEGORY);
      setEditingCatId(null);
      setCatBaseHash(null);
      setConflictState(null);
      closeFormTab();
    } catch (err) {
      if (err.isConflict) {
        setConflictState({
          type: "category",
          id: editingCatId,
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

  const submitBrand = async (forceOverwrite = false) => {
    const payload = {
      name: brandValues.name.trim(),
      slug: (brandValues.slug || slugify(brandValues.name)).trim(),
      logoUrl: (brandValues.logoUrl || "").trim(),
    };
    const errors = validateBrandForm(payload, brands, editingBrandId);
    if (Object.keys(errors).length > 0) {
      setBrandErrors(errors);
      return;
    }

    try {
      setSubmitting(true);
      if (editingBrandId) {
        const updated = await updateBrand(editingBrandId, payload, {
          baseHash: brandBaseHash,
          forceOverwrite,
        });
        dispatch(upsertBrand(updated));
        broadcastAdminMutation({
          summary: `Thương hiệu "${updated.name}" vừa được cập nhật`,
        });
        showSuccess(`Đã cập nhật thương hiệu "${updated.name}".`);
      } else {
        const created = await createBrand(payload);
        dispatch(upsertBrand(created));
        broadcastAdminMutation({
          summary: `Thương hiệu mới "${created.name}" vừa được tạo`,
        });
        showSuccess(`Đã thêm thương hiệu "${created.name}".`);
      }
      clearBrandDraft(INITIAL_BRAND);
      setEditingBrandId(null);
      setBrandBaseHash(null);
      setConflictState(null);
      closeFormTab();
    } catch (err) {
      if (err.isConflict) {
        setConflictState({
          type: "brand",
          id: editingBrandId,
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

  const submitSupplier = async (forceOverwrite = false) => {
    const payload = {
      name: supValues.name.trim(),
      contactInfo: (supValues.contactInfo || "").trim(),
      address: (supValues.address || "").trim(),
    };
    const errors = validateSupplierForm(payload, suppliers, editingSupId);
    if (Object.keys(errors).length > 0) {
      setSupErrors(errors);
      return;
    }

    try {
      setSubmitting(true);
      if (editingSupId) {
        const updated = await updateSupplier(editingSupId, payload, {
          baseHash: supBaseHash,
          forceOverwrite,
        });
        dispatch(upsertSupplier(updated));
        broadcastAdminMutation({
          summary: `Nhà cung cấp "${updated.name}" vừa được cập nhật`,
        });
        showSuccess(`Đã cập nhật nhà cung cấp "${updated.name}".`);
      } else {
        const created = await createSupplier(payload);
        dispatch(upsertSupplier(created));
        broadcastAdminMutation({
          summary: `Nhà cung cấp mới "${created.name}" vừa được tạo`,
        });
        showSuccess(`Đã thêm nhà cung cấp "${created.name}".`);
      }
      clearSupDraft(INITIAL_SUPPLIER);
      setEditingSupId(null);
      setSupBaseHash(null);
      setConflictState(null);
      closeFormTab();
    } catch (err) {
      if (err.isConflict) {
        setConflictState({
          type: "supplier",
          id: editingSupId,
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
    const label =
      activeTab === "categories"
        ? "danh mục"
        : activeTab === "brands"
        ? "thương hiệu"
        : "nhà cung cấp";
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa ${selectedIds.length} ${label} đã chọn?`
      )
    ) {
      return;
    }

    try {
      for (const id of selectedIds) {
        if (activeTab === "categories") {
          await deleteCategory(id);
          dispatch(removeCategoryLocal(id));
        } else if (activeTab === "brands") {
          await deleteBrand(id);
          dispatch(removeBrandLocal(id));
        } else {
          await deleteSupplier(id);
          dispatch(removeSupplierLocal(id));
        }
      }
      setSelectedIds([]);
      broadcastAdminMutation({
        summary: `Đã xóa ${selectedIds.length} ${label}`,
      });
      showSuccess(`Đã xóa ${selectedIds.length} ${label}.`);
    } catch (err) {
      showError(err.message);
    }
  };

  const columns = useMemo(() => {
    if (activeTab === "suppliers") {
      return [
        {
          key: "name",
          title: "Name",
          width: "26%",
          sortValue: (r) => r.name,
          exportValue: (r) => r.name,
          render: (r) => (
            <button
              type="button"
              className="text-link"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(r);
              }}
            >
              {r.name}
            </button>
          ),
        },
        {
          key: "contactInfo",
          title: "Contact Info",
          width: "28%",
          sortValue: (r) => r.contactInfo || "",
          exportValue: (r) => r.contactInfo || "",
          render: (r) => r.contactInfo || "—",
        },
        {
          key: "address",
          title: "Address",
          width: "34%",
          sortValue: (r) => r.address || "",
          exportValue: (r) => r.address || "",
          render: (r) => r.address || "—",
        },
        {
          key: "active",
          title: "Active",
          width: "80px",
          sortable: false,
          exportValue: () => "yes",
          render: () => "yes",
        },
      ];
    }

    return [
      {
        key: "name",
        title: "Name",
        width: "30%",
        sortValue: (r) => r.name,
        exportValue: (r) => r.name,
        render: (r) => (
          <button
            type="button"
            className="text-link"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEdit(r);
            }}
          >
            {r.name}
          </button>
        ),
      },
      {
        key: "slug",
        title: "Slug (SEO URL)",
        width: "28%",
        sortValue: (r) => r.slug || "",
        exportValue: (r) => r.slug || "",
        render: (r) => <span className="mono">{r.slug}</span>,
      },
      {
        key: "productsCount",
        title: "Products Count",
        width: "18%",
        sortValue: (r) =>
          activeTab === "categories"
            ? productCountByCat[r.id] || 0
            : productCountByBrand[r.id] || 0,
        exportValue: (r) =>
          activeTab === "categories"
            ? productCountByCat[r.id] || 0
            : productCountByBrand[r.id] || 0,
        render: (r) =>
          activeTab === "categories"
            ? productCountByCat[r.id] || 0
            : productCountByBrand[r.id] || 0,
      },
      {
        key: "active",
        title: "Active",
        width: "80px",
        sortable: false,
        exportValue: () => "yes",
        render: () => "yes",
      },
    ];
  }, [activeTab, handleOpenEdit, productCountByBrand, productCountByCat]);

  return (
    <div className="cat-brand-page">
      <ConflictModal
        conflict={conflictState}
        onCancel={() => setConflictState(null)}
        onReloadLatest={async () => {
          if (!conflictState) return;
          if (conflictState.type === "category") {
            const latest = await getCategoryById(conflictState.id);
            dispatch(upsertCategory(latest));
            handleOpenEdit(latest);
          } else if (conflictState.type === "brand") {
            const latest = await getBrandById(conflictState.id);
            dispatch(upsertBrand(latest));
            handleOpenEdit(latest);
          } else if (conflictState.type === "supplier") {
            const latest = await getSupplierById(conflictState.id);
            dispatch(upsertSupplier(latest));
            handleOpenEdit(latest);
          }
          setConflictState(null);
          showSuccess("Đã nạp dữ liệu mới nhất từ máy chủ.");
        }}
        onForceOverwrite={() => {
          if (!conflictState) return;
          if (conflictState.type === "category") submitCategory(true);
          else if (conflictState.type === "brand") submitBrand(true);
          else if (conflictState.type === "supplier") submitSupplier(true);
        }}
      />

      {/* Thanh chuyển nhanh giữa Danh mục / Thương hiệu / Nhà cung cấp */}
      <div className="section-switch">
        <button
          type="button"
          className={`sec-btn ${
            activeTab === "categories" ? "is-active" : ""
          }`}
          onClick={() => handleSwitchSection("categories")}
        >
          Categories ({categories.length})
        </button>
        <button
          type="button"
          className={`sec-btn ${activeTab === "brands" ? "is-active" : ""}`}
          onClick={() => handleSwitchSection("brands")}
        >
          Brands ({brands.length})
        </button>
        <button
          type="button"
          className={`sec-btn ${
            activeTab === "suppliers" ? "is-active" : ""
          }`}
          onClick={() => handleSwitchSection("suppliers")}
        >
          Suppliers ({suppliers.length})
        </button>
      </div>

      {/* CHẾ ĐỘ 1: TAB DANH SÁCH CHÍNH */}
      {!isFormTabActive && (
        <>
          <FilterBar
            searchLabel="Search in Name, Slug, Contact columns"
            searchPlaceholder="Search"
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            toggleLabel={
              activeTab === "suppliers" ? undefined : "Only With Products (> 0)"
            }
            toggleChecked={onlyWithProducts}
            onToggleChange={
              activeTab === "suppliers" ? undefined : setOnlyWithProducts
            }
            advancedFields={advancedFields}
            conditions={advConditions}
            onConditionChange={(key, nextVal) =>
              setAdvConditions((prev) => ({ ...prev, [key]: nextVal }))
            }
            onClearConditions={() => setAdvConditions({})}
            onClearAll={() => {
              setSearchQuery("");
              setOnlyWithProducts(false);
              setAdvConditions({});
            }}
          />

          <DataTable
            columns={columns}
            rows={filteredList}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onAdd={handleOpenCreate}
            onEditSelected={() => {
              const found = filteredList.find((x) => x.id === selectedIds[0]);
              if (found) handleOpenEdit(found);
            }}
            onDeleteSelected={handleDeleteSelected}
            onViewSelected={() => {
              const found = filteredList.find((x) => x.id === selectedIds[0]);
              if (found) handleOpenEdit(found);
            }}
            onExportCsv={() =>
              exportRowsToCsv(`ptech_${activeTab}`, columns, filteredList)
            }
          />
        </>
      )}

      {/* CHẾ ĐỘ 2: TAB MỚI KHI THÊM / SỬA */}
      {isFormTabActive && (
        <div className="form-tab-sheet">
          {activeTab === "categories" && (
            <>
              <div className="form-tab-head">
                <div>
                  <h2>
                    {editingCatId
                      ? `Edit Category: ${catValues.name}`
                      : "Create New Category"}
                  </h2>
                  <p>Tự động chuyển tên tiếng Việt thành đường dẫn Slug chuẩn SEO.</p>
                </div>
                <Button size="sm" variant="ghost" onClick={closeFormTab}>
                  ← Quay lại danh sách
                </Button>
              </div>

              <DraftBanner
                hasDraft={hasCatDraft}
                draftSavedAt={catDraftSavedAt}
                onClearDraft={() => clearCatDraft(INITIAL_CATEGORY)}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitCategory(false);
                }}
                className="form-grid"
                noValidate
              >
                <div className="form-row-2">
                  <TextField
                    name="name"
                    label="Category Name"
                    placeholder="VD: Laptop Gaming, Linh kiện PC..."
                    value={catValues.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setCatValues((prev) => ({
                        ...prev,
                        name,
                        slug: slugify(name),
                      }));
                      setCatErrors({});
                    }}
                    error={catErrors.name}
                    required
                  />

                  <TextField
                    name="slug"
                    label="Slug (Auto-generated)"
                    placeholder="laptop-gaming"
                    value={catValues.slug}
                    onChange={(e) => {
                      setCatValues((prev) => ({
                        ...prev,
                        slug: slugify(e.target.value),
                      }));
                      setCatErrors({});
                    }}
                    error={catErrors.slug}
                    required
                  />
                </div>

                {similarExistingItems.length > 0 && (
                  <div className="duplicate-guard-box">
                    <strong>
                      Cảnh báo tránh nhập trùng ({similarExistingItems.length} danh mục tương tự):
                    </strong>
                    <ul>
                      {similarExistingItems.map((c) => (
                        <li key={c.id}>
                          <span>
                            {c.name} (<code>{c.slug}</code>)
                          </span>
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => handleOpenEdit(c)}
                          >
                            Sửa mục này
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="form-actions">
                  <Button type="submit" variant="primary" loading={submitting}>
                    {editingCatId ? "SAVE CATEGORY" : "CREATE CATEGORY"}
                  </Button>
                  <Button variant="outline" onClick={closeFormTab}>
                    CANCEL
                  </Button>
                </div>
              </form>
            </>
          )}

          {activeTab === "brands" && (
            <>
              <div className="form-tab-head">
                <div>
                  <h2>
                    {editingBrandId
                      ? `Edit Brand: ${brandValues.name}`
                      : "Create New Brand"}
                  </h2>
                  <p>Tự động điền Slug và kiểm tra trùng tên hãng tức thì.</p>
                </div>
                <Button size="sm" variant="ghost" onClick={closeFormTab}>
                  ← Quay lại danh sách
                </Button>
              </div>

              <DraftBanner
                hasDraft={hasBrandDraft}
                draftSavedAt={brandDraftSavedAt}
                onClearDraft={() => clearBrandDraft(INITIAL_BRAND)}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitBrand(false);
                }}
                className="form-grid"
                noValidate
              >
                <div className="form-row-2">
                  <TextField
                    name="name"
                    label="Brand Name"
                    placeholder="VD: ASUS, Apple, MSI..."
                    value={brandValues.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setBrandValues((prev) => ({
                        ...prev,
                        name,
                        slug: slugify(name),
                      }));
                      setBrandErrors({});
                    }}
                    error={brandErrors.name}
                    required
                  />

                  <TextField
                    name="slug"
                    label="Slug (Auto-generated)"
                    placeholder="asus"
                    value={brandValues.slug}
                    onChange={(e) => {
                      setBrandValues((prev) => ({
                        ...prev,
                        slug: slugify(e.target.value),
                      }));
                      setBrandErrors({});
                    }}
                    error={brandErrors.slug}
                    required
                  />
                </div>

                <TextField
                  name="logoUrl"
                  label="Logo URL (Optional)"
                  placeholder="https://..."
                  value={brandValues.logoUrl}
                  onChange={(e) =>
                    setBrandValues((prev) => ({
                      ...prev,
                      logoUrl: e.target.value,
                    }))
                  }
                />

                {similarExistingItems.length > 0 && (
                  <div className="duplicate-guard-box">
                    <strong>Thương hiệu tương tự đã tồn tại:</strong>
                    <ul>
                      {similarExistingItems.map((b) => (
                        <li key={b.id}>
                          <span>
                            {b.name} (<code>{b.slug}</code>)
                          </span>
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => handleOpenEdit(b)}
                          >
                            Sửa hãng này
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="form-actions">
                  <Button type="submit" variant="primary" loading={submitting}>
                    {editingBrandId ? "SAVE BRAND" : "CREATE BRAND"}
                  </Button>
                  <Button variant="outline" onClick={closeFormTab}>
                    CANCEL
                  </Button>
                </div>
              </form>
            </>
          )}

          {activeTab === "suppliers" && (
            <>
              <div className="form-tab-head">
                <div>
                  <h2>
                    {editingSupId
                      ? `Edit Supplier: ${supValues.name}`
                      : "Create New Supplier"}
                  </h2>
                  <p>Quản lý thông tin nhà phân phối và liên hệ nhập kho.</p>
                </div>
                <Button size="sm" variant="ghost" onClick={closeFormTab}>
                  ← Quay lại danh sách
                </Button>
              </div>

              <DraftBanner
                hasDraft={hasSupDraft}
                draftSavedAt={supDraftSavedAt}
                onClearDraft={() => clearSupDraft(INITIAL_SUPPLIER)}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitSupplier(false);
                }}
                className="form-grid"
                noValidate
              >
                <div className="form-row-2">
                  <TextField
                    name="name"
                    label="Supplier Name"
                    placeholder="VD: Synnex FPT, Digiworld..."
                    value={supValues.name}
                    onChange={(e) => {
                      setSupValues((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }));
                      setSupErrors({});
                    }}
                    error={supErrors.name}
                    required
                  />

                  <TextField
                    name="contactInfo"
                    label="Contact Info (Phone / Email)"
                    placeholder="0909 123 456 - sales@fpt.com.vn"
                    value={supValues.contactInfo}
                    onChange={(e) =>
                      setSupValues((prev) => ({
                        ...prev,
                        contactInfo: e.target.value,
                      }))
                    }
                  />
                </div>

                <TextField
                  name="address"
                  label="Warehouse / Office Address"
                  placeholder="Quận 7, TP. Hồ Chí Minh"
                  value={supValues.address}
                  onChange={(e) =>
                    setSupValues((prev) => ({
                      ...prev,
                      address: e.target.value,
                    }))
                  }
                />

                {similarExistingItems.length > 0 && (
                  <div className="duplicate-guard-box">
                    <strong>Nhà cung cấp tương tự đã tồn tại:</strong>
                    <ul>
                      {similarExistingItems.map((s) => (
                        <li key={s.id}>
                          <span>{s.name}</span>
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => handleOpenEdit(s)}
                          >
                            Sửa NCC này
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="form-actions">
                  <Button type="submit" variant="primary" loading={submitting}>
                    {editingSupId ? "SAVE SUPPLIER" : "CREATE SUPPLIER"}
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

export default CategoriesBrands;
