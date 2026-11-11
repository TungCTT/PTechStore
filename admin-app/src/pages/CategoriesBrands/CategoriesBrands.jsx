import React, { useState, useMemo } from "react";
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
import {
  validateCategoryForm,
  validateBrandForm,
  validateSupplierForm,
} from "../../utils/validators";
import TextField from "../../components/common/TextField/TextField";
import Button from "../../components/common/Button/Button";
import DraftBanner from "../../components/common/DraftBanner/DraftBanner";
import ConflictModal from "../../components/common/ConflictModal/ConflictModal";
import {
  IconSearch,
  IconEdit,
  IconTrash,
  IconPlus,
} from "../../components/common/Icons/Icons";
import "./CategoriesBrands.css";

const INITIAL_CATEGORY = { name: "", slug: "" };
const INITIAL_BRAND = { name: "", slug: "", logoUrl: "" };
const INITIAL_SUPPLIER = { name: "", contactInfo: "", address: "" };

function CategoriesBrands() {
  const dispatch = useAppDispatch();
  const { categories, brands, suppliers } = useAppSelector(
    (state) => state.adminData
  );
  const { showSuccess, showError } = useNotification();

  const [activeTab, setActiveTab] = useState("categories"); // "categories" | "brands" | "suppliers"
  const [searchQuery, setSearchQuery] = useState("");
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

  // Live similar items warning to prevent duplicate entry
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

  // Filtered list
  const filteredList = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    const source =
      activeTab === "categories"
        ? categories
        : activeTab === "brands"
        ? brands
        : suppliers;
    if (!q) return source;
    return source.filter(
      (item) =>
        normalizeSearchText(item.name).includes(q) ||
        normalizeSearchText(item.slug || "").includes(q) ||
        normalizeSearchText(item.contactInfo || "").includes(q) ||
        normalizeSearchText(item.address || "").includes(q)
    );
  }, [activeTab, categories, brands, suppliers, searchQuery]);

  // Category Handlers
  const handleStartEditCategory = (cat) => {
    setEditingCatId(cat.id);
    setCatBaseHash(
      computeSnapshotHash(cat, ["name", "slug"])
    );
    setCatValues({ name: cat.name || "", slug: cat.slug || "" });
    setCatErrors({});
  };

  const handleResetCategory = () => {
    clearCatDraft(INITIAL_CATEGORY);
    setEditingCatId(null);
    setCatBaseHash(null);
    setCatErrors({});
  };

  const submitCategory = async (forceOverwrite = false) => {
    const payload = {
      name: catValues.name.trim(),
      slug: (catValues.slug || slugify(catValues.name)).trim(),
    };
    const errors = validateCategoryForm(
      payload,
      categories,
      editingCatId
    );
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
      handleResetCategory();
      setConflictState(null);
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

  // Brand Handlers
  const handleStartEditBrand = (brand) => {
    setEditingBrandId(brand.id);
    setBrandBaseHash(
      computeSnapshotHash(brand, ["name", "slug", "logoUrl"])
    );
    setBrandValues({
      name: brand.name || "",
      slug: brand.slug || "",
      logoUrl: brand.logoUrl || "",
    });
    setBrandErrors({});
  };

  const handleResetBrand = () => {
    clearBrandDraft(INITIAL_BRAND);
    setEditingBrandId(null);
    setBrandBaseHash(null);
    setBrandErrors({});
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
      handleResetBrand();
      setConflictState(null);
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

  // Supplier Handlers
  const handleStartEditSupplier = (sup) => {
    setEditingSupId(sup.id);
    setSupBaseHash(
      computeSnapshotHash(sup, ["name", "contactInfo", "address"])
    );
    setSupValues({
      name: sup.name || "",
      contactInfo: sup.contactInfo || "",
      address: sup.address || "",
    });
    setSupErrors({});
  };

  const handleResetSupplier = () => {
    clearSupDraft(INITIAL_SUPPLIER);
    setEditingSupId(null);
    setSupBaseHash(null);
    setSupErrors({});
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
      handleResetSupplier();
      setConflictState(null);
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

  const handleDeleteItem = async (item) => {
    const label =
      activeTab === "categories"
        ? "danh mục"
        : activeTab === "brands"
        ? "thương hiệu"
        : "nhà cung cấp";
    if (!window.confirm(`Bạn có chắc muốn xóa ${label} "${item.name}"?`)) {
      return;
    }

    try {
      if (activeTab === "categories") {
        await deleteCategory(item.id);
        dispatch(removeCategoryLocal(item.id));
      } else if (activeTab === "brands") {
        await deleteBrand(item.id);
        dispatch(removeBrandLocal(item.id));
      } else {
        await deleteSupplier(item.id);
        dispatch(removeSupplierLocal(item.id));
      }
      broadcastAdminMutation({
        summary: `Đã xóa ${label} "${item.name}"`,
      });
      showSuccess(`Đã xóa ${label} "${item.name}".`);
    } catch (err) {
      showError(err.message);
    }
  };

  const handleReloadConflict = async () => {
    if (!conflictState) return;
    try {
      if (conflictState.type === "category") {
        const latest = await getCategoryById(conflictState.id);
        dispatch(upsertCategory(latest));
        handleStartEditCategory(latest);
      } else if (conflictState.type === "brand") {
        const latest = await getBrandById(conflictState.id);
        dispatch(upsertBrand(latest));
        handleStartEditBrand(latest);
      } else if (conflictState.type === "supplier") {
        const latest = await getSupplierById(conflictState.id);
        dispatch(upsertSupplier(latest));
        handleStartEditSupplier(latest);
      }
      setConflictState(null);
      showSuccess("Đã nạp dữ liệu mới nhất từ máy chủ.");
    } catch (err) {
      showError(err.message);
    }
  };

  const handleForceOverwriteConflict = () => {
    if (!conflictState) return;
    if (conflictState.type === "category") submitCategory(true);
    else if (conflictState.type === "brand") submitBrand(true);
    else if (conflictState.type === "supplier") submitSupplier(true);
  };

  return (
    <div className="cat-brand-page">
      <ConflictModal
        conflict={conflictState}
        onCancel={() => setConflictState(null)}
        onReloadLatest={handleReloadConflict}
        onForceOverwrite={handleForceOverwriteConflict}
      />

      <div className="cat-brand-header">
        <div>
          <h1>Danh mục, Thương hiệu & Nhà cung cấp</h1>
          <p>
            Tự động tạo đường dẫn (slug), gợi ý chống nhập trùng theo thời gian thực và lưu nháp tự động.
          </p>
        </div>

        <div className="cat-brand-tabs" role="tablist">
          <button
            type="button"
            className={`cat-brand-tab ${
              activeTab === "categories" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("categories")}
          >
            Danh mục ({categories.length})
          </button>
          <button
            type="button"
            className={`cat-brand-tab ${
              activeTab === "brands" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("brands")}
          >
            Thương hiệu ({brands.length})
          </button>
          <button
            type="button"
            className={`cat-brand-tab ${
              activeTab === "suppliers" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("suppliers")}
          >
            Nhà cung cấp ({suppliers.length})
          </button>
        </div>
      </div>

      <div className="cat-brand-grid">
        {/* Left Column: 1-Step Form */}
        <section className="cat-brand-form-card">
          {activeTab === "categories" && (
            <>
              <div className="cat-brand-form-card__head">
                <h2>
                  {editingCatId ? "Cập nhật Danh mục" : "Thêm Danh mục mới"}
                </h2>
                {editingCatId && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleResetCategory}
                  >
                    + Chuyển sang tạo mới
                  </Button>
                )}
              </div>

              <DraftBanner
                hasDraft={hasCatDraft}
                draftSavedAt={catDraftSavedAt}
                onClearDraft={handleResetCategory}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitCategory(false);
                }}
                className="cat-brand-form"
                noValidate
              >
                <TextField
                  name="name"
                  label="Tên danh mục"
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
                  label="Đường dẫn tĩnh (Slug tự điền)"
                  placeholder="vd: laptop-gaming"
                  value={catValues.slug}
                  onChange={(e) => {
                    setCatValues((prev) => ({
                      ...prev,
                      slug: slugify(e.target.value),
                    }));
                    setCatErrors({});
                  }}
                  error={catErrors.slug}
                  hint="Tự động chuyển tiếng Việt có dấu thành slug chuẩn SEO."
                  required
                />

                {similarExistingItems.length > 0 && (
                  <div className="duplicate-guard-box">
                    <strong>
                      Cảnh báo tránh nhập trùng ({similarExistingItems.length}{" "}
                      danh mục tương tự đã có):
                    </strong>
                    <ul>
                      {similarExistingItems.map((c) => (
                        <li key={c.id}>
                          <span>
                            {c.name} (<code>{c.slug}</code>)
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartEditCategory(c)}
                          >
                            Sửa mục này
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="cat-brand-form__actions">
                  {editingCatId && (
                    <Button variant="outline" onClick={handleResetCategory}>
                      Hủy sửa
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    fullWidth={!editingCatId}
                  >
                    <IconPlus size={16} />
                    {editingCatId ? "Lưu thay đổi" : "Tạo danh mục"}
                  </Button>
                </div>
              </form>
            </>
          )}

          {activeTab === "brands" && (
            <>
              <div className="cat-brand-form-card__head">
                <h2>
                  {editingBrandId
                    ? "Cập nhật Thương hiệu"
                    : "Thêm Thương hiệu mới"}
                </h2>
                {editingBrandId && (
                  <Button size="sm" variant="ghost" onClick={handleResetBrand}>
                    + Chuyển sang tạo mới
                  </Button>
                )}
              </div>

              <DraftBanner
                hasDraft={hasBrandDraft}
                draftSavedAt={brandDraftSavedAt}
                onClearDraft={handleResetBrand}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitBrand(false);
                }}
                className="cat-brand-form"
                noValidate
              >
                <TextField
                  name="name"
                  label="Tên thương hiệu (Hãng)"
                  placeholder="VD: ASUS, Apple, MSI, Kingston..."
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
                  label="Slug thương hiệu (Tự điền)"
                  placeholder="vd: asus"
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

                <TextField
                  name="logoUrl"
                  label="URL Logo thương hiệu (Tùy chọn)"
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
                    <strong>
                      Thương hiệu tương tự đã tồn tại (tránh nhập trùng):
                    </strong>
                    <ul>
                      {similarExistingItems.map((b) => (
                        <li key={b.id}>
                          <span>
                            {b.name} (<code>{b.slug}</code>)
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartEditBrand(b)}
                          >
                            Sửa hãng này
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="cat-brand-form__actions">
                  {editingBrandId && (
                    <Button variant="outline" onClick={handleResetBrand}>
                      Hủy sửa
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    fullWidth={!editingBrandId}
                  >
                    <IconPlus size={16} />
                    {editingBrandId ? "Lưu thay đổi" : "Tạo thương hiệu"}
                  </Button>
                </div>
              </form>
            </>
          )}

          {activeTab === "suppliers" && (
            <>
              <div className="cat-brand-form-card__head">
                <h2>
                  {editingSupId
                    ? "Cập nhật Nhà cung cấp"
                    : "Thêm Nhà cung cấp mới"}
                </h2>
                {editingSupId && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleResetSupplier}
                  >
                    + Chuyển sang tạo mới
                  </Button>
                )}
              </div>

              <DraftBanner
                hasDraft={hasSupDraft}
                draftSavedAt={supDraftSavedAt}
                onClearDraft={handleResetSupplier}
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitSupplier(false);
                }}
                className="cat-brand-form"
                noValidate
              >
                <TextField
                  name="name"
                  label="Tên nhà cung cấp / Nhà phân phối"
                  placeholder="VD: Digiworld, Synnex FPT, Viễn Sơn..."
                  value={supValues.name}
                  onChange={(e) => {
                    setSupValues((prev) => ({ ...prev, name: e.target.value }));
                    setSupErrors({});
                  }}
                  error={supErrors.name}
                  required
                />

                <TextField
                  name="contactInfo"
                  label="Thông tin liên hệ (SĐT / Email)"
                  placeholder="VD: 0909 123 456 - sales@fpt.com.vn"
                  value={supValues.contactInfo}
                  onChange={(e) =>
                    setSupValues((prev) => ({
                      ...prev,
                      contactInfo: e.target.value,
                    }))
                  }
                />

                <TextField
                  name="address"
                  label="Địa chỉ kho / Văn phòng"
                  placeholder="VD: Quận 7, TP. Hồ Chí Minh"
                  value={supValues.address}
                  onChange={(e) =>
                    setSupValues((prev) => ({
                      ...prev,
                      address: e.target.value,
                    }))
                  }
                  multiline
                  rows={2}
                />

                {similarExistingItems.length > 0 && (
                  <div className="duplicate-guard-box">
                    <strong>
                      Nhà cung cấp tương tự đã tồn tại (tránh nhập trùng):
                    </strong>
                    <ul>
                      {similarExistingItems.map((s) => (
                        <li key={s.id}>
                          <span>{s.name}</span>
                          <button
                            type="button"
                            onClick={() => handleStartEditSupplier(s)}
                          >
                            Sửa NCC này
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="cat-brand-form__actions">
                  {editingSupId && (
                    <Button variant="outline" onClick={handleResetSupplier}>
                      Hủy sửa
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    loading={submitting}
                    fullWidth={!editingSupId}
                  >
                    <IconPlus size={16} />
                    {editingSupId ? "Lưu thay đổi" : "Tạo nhà cung cấp"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </section>

        {/* Right Column: Instant Filterable List */}
        <section className="cat-brand-list-card">
          <div className="cat-brand-list-card__top">
            <div className="cat-brand-search">
              <IconSearch size={17} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm nhanh theo tên, slug, SĐT (hỗ trợ gõ không dấu)..."
              />
            </div>
            <span className="cat-brand-count">
              Hiển thị <strong>{filteredList.length}</strong> bản ghi
            </span>
          </div>

          {filteredList.length === 0 ? (
            <div className="cat-brand-empty">
              Không tìm thấy dữ liệu phù hợp với từ khóa "{searchQuery}".
            </div>
          ) : (
            <div className="cat-brand-table-wrap">
              <table className="cat-brand-table">
                <thead>
                  <tr>
                    <th>Tên</th>
                    <th>
                      {activeTab === "suppliers"
                        ? "Liên hệ / Địa chỉ"
                        : "Đường dẫn (Slug)"}
                    </th>
                    <th style={{ width: 120, textAlign: "right" }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="cat-brand-name-cell">
                          {activeTab === "brands" && item.logoUrl && (
                            <img
                              src={item.logoUrl}
                              alt={item.name}
                              className="brand-mini-logo"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          )}
                          <strong>{item.name}</strong>
                        </div>
                      </td>
                      <td>
                        {activeTab === "suppliers" ? (
                          <div className="supplier-sub-info">
                            <span>{item.contactInfo || "Chưa có SĐT"}</span>
                            {item.address && <small>{item.address}</small>}
                          </div>
                        ) : (
                          <code className="slug-pill">{item.slug}</code>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="row-action-btn"
                            title="Chỉnh sửa"
                            onClick={() => {
                              if (activeTab === "categories")
                                handleStartEditCategory(item);
                              else if (activeTab === "brands")
                                handleStartEditBrand(item);
                              else handleStartEditSupplier(item);
                            }}
                          >
                            <IconEdit size={15} />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            className="row-action-btn is-danger"
                            title="Xóa"
                            onClick={() => handleDeleteItem(item)}
                          >
                            <IconTrash size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default CategoriesBrands;
