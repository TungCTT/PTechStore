import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  upsertProduct,
  removeProductLocal,
  upsertVariant,
  removeVariantLocal,
  upsertCategory,
  upsertBrand,
} from "../../redux/slices/adminDataSlice";
import {
  createProduct,
  updateProduct,
  deleteProduct,
  getProductById,
  createProductVariant,
  updateProductVariant,
  updateVariantStock,
  deleteProductVariant,
  getProductVariantById,
  replaceVariantAttributes,
  getProductImagesByProduct,
  createProductImage,
  deleteProductImage,
  getProductSpecificationsByProduct,
  replaceProductSpecifications,
  createCategory,
  createBrand,
} from "../../services/catalogService";
import { computeSnapshotHash } from "../../services/concurrencyService";
import { broadcastAdminMutation } from "../../hooks/useMultiTabSync";
import useAutoDraft from "../../hooks/useAutoDraft";
import useNotification from "../../hooks/useNotification";
import { STORAGE_KEYS } from "../../constants/storageKeys";
import { slugify, suggestSku, normalizeSearchText } from "../../utils/slugify";
import { formatCurrency } from "../../utils/formatters";
import { validateProductForm, validateVariantForm } from "../../utils/validators";
import TextField from "../../components/common/TextField/TextField";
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
import "./Products.css";

const COMMON_SPEC_TEMPLATES = [
  { groupName: "Cấu hình", name: "CPU" },
  { groupName: "Cấu hình", name: "RAM" },
  { groupName: "Cấu hình", name: "Ổ cứng" },
  { groupName: "Cấu hình", name: "Card đồ họa (GPU)" },
  { groupName: "Hiển thị", name: "Màn hình" },
  { groupName: "Pin & Nguồn", name: "Pin" },
  { groupName: "Thiết kế", name: "Trọng lượng" },
  { groupName: "Thông tin chung", name: "Bảo hành" },
];

const INITIAL_PRODUCT_DRAFT = {
  name: "",
  description: "",
  status: "ACTIVE",
  categoryId: "",
  brandId: "",
  // Optional 1-step initial SKU when creating a new product
  initialSku: "",
  initialPrice: "",
  initialStock: "10",
  initialImageUrl: "",
  initialAttrText: "", // e.g. "RAM: 16GB, Màu: Đen"
};

const INITIAL_VARIANT_DRAFT = {
  sku: "",
  price: "",
  stock: "10",
  imageUrl: "",
  attrText: "",
};

function parseAttrText(text) {
  if (!text || !text.trim()) return [];
  return text
    .split(",")
    .map((pair) => {
      const [name, ...rest] = pair.split(":");
      return {
        name: (name || "").trim(),
        value: rest.join(":").trim(),
      };
    })
    .filter((a) => a.name && a.value);
}

function formatAttributesToText(attributes = []) {
  if (!Array.isArray(attributes) || attributes.length === 0) return "";
  return attributes.map((a) => `${a.name}: ${a.value}`).join(", ");
}

function Products() {
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const { products, variants, categories, brands } = useAppSelector(
    (state) => state.adminData
  );
  const { showSuccess, showError } = useNotification();

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [filterBrandId, setFilterBrandId] = useState("");
  const [filterStock, setFilterStock] = useState(
    searchParams.get("stock") || "all"
  );

  // Editing Product State
  const [editingProductId, setEditingProductId] = useState(null);
  const [productBaseHash, setProductBaseHash] = useState(null);
  const [productErrors, setProductErrors] = useState({});
  const [submittingProduct, setSubmittingProduct] = useState(false);

  // Conflict Modal State
  const [conflictState, setConflictState] = useState(null);

  // Auto-Draft for Product Form
  const {
    values: prodValues,
    setValues: setProdValues,
    hasDraft: hasProdDraft,
    draftSavedAt: prodDraftSavedAt,
    clearDraft: clearProdDraft,
  } = useAutoDraft(
    editingProductId
      ? `${STORAGE_KEYS.DRAFT_PREFIX}product_${editingProductId}`
      : `${STORAGE_KEYS.DRAFT_PREFIX}product_new`,
    INITIAL_PRODUCT_DRAFT
  );

  // Variant Management inside Selected Product
  const [editingVariantId, setEditingVariantId] = useState(null);
  const [variantBaseHash, setVariantBaseHash] = useState(null);
  const [variantErrors, setVariantErrors] = useState({});
  const [submittingVariant, setSubmittingVariant] = useState(false);

  const {
    values: varValues,
    setValues: setVarValues,
    hasDraft: hasVarDraft,
    draftSavedAt: varDraftSavedAt,
    clearDraft: clearVarDraft,
  } = useAutoDraft(
    editingProductId
      ? `${STORAGE_KEYS.DRAFT_PREFIX}variant_${editingProductId}_${
          editingVariantId || "new"
        }`
      : `${STORAGE_KEYS.DRAFT_PREFIX}variant_standalone`,
    INITIAL_VARIANT_DRAFT
  );

  // Product Images & Specifications for Editing Product
  const [productImages, setProductImages] = useState([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [productSpecs, setProductSpecs] = useState([]);
  const [savingSpecs, setSavingSpecs] = useState(false);

  // Lookup Maps
  const categoryOptions = useMemo(
    () =>
      categories.map((c) => ({
        value: c.id,
        label: c.name,
        subLabel: `Slug: ${c.slug}`,
      })),
    [categories]
  );

  const brandOptions = useMemo(
    () =>
      brands.map((b) => ({
        value: b.id,
        label: b.name,
        subLabel: `Slug: ${b.slug}`,
      })),
    [brands]
  );

  const variantsByProductMap = useMemo(() => {
    const map = {};
    variants.forEach((v) => {
      if (!map[v.productId]) map[v.productId] = [];
      map[v.productId].push(v);
    });
    return map;
  }, [variants]);

  // Live duplicate product detection while typing
  const similarProducts = useMemo(() => {
    const q = normalizeSearchText(prodValues.name);
    if (!q || q.length < 3) return [];
    return products
      .filter(
        (p) =>
          p.id !== editingProductId &&
          normalizeSearchText(p.name).includes(q)
      )
      .slice(0, 4);
  }, [prodValues.name, products, editingProductId]);

  // Live SKU duplicate check (both for 1-step initialSku and variant SKU)
  const initialSkuDuplicate = useMemo(() => {
    const skuNorm = normalizeSearchText(prodValues.initialSku);
    if (!skuNorm) return null;
    return variants.find((v) => normalizeSearchText(v.sku) === skuNorm) || null;
  }, [prodValues.initialSku, variants]);

  const variantSkuDuplicate = useMemo(() => {
    const skuNorm = normalizeSearchText(varValues.sku);
    if (!skuNorm) return null;
    return (
      variants.find(
        (v) =>
          v.id !== editingVariantId && normalizeSearchText(v.sku) === skuNorm
      ) || null
    );
  }, [varValues.sku, variants, editingVariantId]);

  // Filtered Products List
  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return products.filter((p) => {
      if (filterCategoryId && p.category?.id !== filterCategoryId) return false;
      if (filterBrandId && p.brand?.id !== filterBrandId) return false;

      const prodVariants = variantsByProductMap[p.id] || [];
      if (filterStock === "low") {
        const hasLow = prodVariants.some((v) => Number(v.stock) <= 5);
        if (!hasLow) return false;
      } else if (filterStock === "out") {
        const hasOut = prodVariants.some((v) => Number(v.stock) <= 0);
        if (!hasOut) return false;
      }

      if (!q) return true;
      const matchName = normalizeSearchText(p.name).includes(q);
      const matchCat = normalizeSearchText(p.category?.name || "").includes(q);
      const matchBrand = normalizeSearchText(p.brand?.name || "").includes(q);
      const matchSku = prodVariants.some((v) =>
        normalizeSearchText(v.sku).includes(q)
      );
      return matchName || matchCat || matchBrand || matchSku;
    });
  }, [
    products,
    variantsByProductMap,
    searchQuery,
    filterCategoryId,
    filterBrandId,
    filterStock,
  ]);

  // Load images & specifications when selecting a product to edit
  useEffect(() => {
    if (!editingProductId) {
      setProductImages([]);
      setProductSpecs([]);
      return;
    }
    let mounted = true;
    Promise.all([
      getProductImagesByProduct(editingProductId).catch(() => []),
      getProductSpecificationsByProduct(editingProductId).catch(() => []),
    ]).then(([imgs, specs]) => {
      if (!mounted) return;
      setProductImages(Array.isArray(imgs) ? imgs : []);
      setProductSpecs(Array.isArray(specs) ? specs : []);
    });
    return () => {
      mounted = false;
    };
  }, [editingProductId]);

  // Inline Quick Create Category / Brand right from Autocomplete
  const handleQuickCreateCategory = async (name) => {
    try {
      const created = await createCategory({
        name,
        slug: slugify(name),
      });
      dispatch(upsertCategory(created));
      broadcastAdminMutation({
        summary: `Danh mục "${created.name}" vừa được tạo nhanh`,
      });
      showSuccess(`Đã tạo nhanh danh mục "${created.name}".`);
      return { value: created.id, label: created.name };
    } catch (err) {
      showError(err.message);
      return null;
    }
  };

  const handleQuickCreateBrand = async (name) => {
    try {
      const created = await createBrand({
        name,
        slug: slugify(name),
        logoUrl: "",
      });
      dispatch(upsertBrand(created));
      broadcastAdminMutation({
        summary: `Thương hiệu "${created.name}" vừa được tạo nhanh`,
      });
      showSuccess(`Đã tạo nhanh thương hiệu "${created.name}".`);
      return { value: created.id, label: created.name };
    } catch (err) {
      showError(err.message);
      return null;
    }
  };

  // Start Editing a Product
  const handleSelectProductToEdit = (product) => {
    setEditingProductId(product.id);
    setProductBaseHash(
      computeSnapshotHash(product, [
        "name",
        "description",
        "status",
        "category",
        "brand",
      ])
    );
    setProdValues({
      name: product.name || "",
      description: product.description || "",
      status: product.status || "ACTIVE",
      categoryId: product.category?.id || "",
      brandId: product.brand?.id || "",
      initialSku: "",
      initialPrice: "",
      initialStock: "10",
      initialImageUrl: "",
      initialAttrText: "",
    });
    setProductErrors({});
    setEditingVariantId(null);
    clearVarDraft(INITIAL_VARIANT_DRAFT);
  };

  const handleResetProductForm = () => {
    clearProdDraft(INITIAL_PRODUCT_DRAFT);
    setEditingProductId(null);
    setProductBaseHash(null);
    setProductErrors({});
    setEditingVariantId(null);
  };

  // Save Product (Create 1-step with optional SKU, or Update existing)
  const submitProductForm = async (forceOverwrite = false) => {
    const errors = validateProductForm(prodValues);
    if (!editingProductId && prodValues.initialSku.trim()) {
      const skuErrs = validateVariantForm(
        {
          sku: prodValues.initialSku,
          price: prodValues.initialPrice,
          stock: prodValues.initialStock,
        },
        variants,
        null
      );
      if (skuErrs.sku) errors.initialSku = skuErrs.sku;
      if (skuErrs.price) errors.initialPrice = skuErrs.price;
      if (skuErrs.stock) errors.initialStock = skuErrs.stock;
    }

    if (Object.keys(errors).length > 0) {
      setProductErrors(errors);
      return;
    }

    const payload = {
      name: prodValues.name.trim(),
      description: (prodValues.description || "").trim(),
      status: prodValues.status || "ACTIVE",
      categoryId: prodValues.categoryId,
      brandId: prodValues.brandId,
    };

    try {
      setSubmittingProduct(true);
      if (editingProductId) {
        const updated = await updateProduct(editingProductId, payload, {
          baseHash: productBaseHash,
          forceOverwrite,
        });
        dispatch(upsertProduct(updated));
        setProductBaseHash(
          computeSnapshotHash(updated, [
            "name",
            "description",
            "status",
            "category",
            "brand",
          ])
        );
        broadcastAdminMutation({
          summary: `Sản phẩm "${updated.name}" vừa được cập nhật`,
        });
        showSuccess(`Đã lưu thay đổi sản phẩm "${updated.name}".`);
        setConflictState(null);
      } else {
        const created = await createProduct(payload);
        dispatch(upsertProduct(created));

        // If user also filled the 1-step initial SKU, create it right away!
        if (prodValues.initialSku.trim()) {
          const createdVariant = await createProductVariant(created.id, {
            sku: prodValues.initialSku.trim(),
            price: Number(prodValues.initialPrice) || 0,
            stock: Number(prodValues.initialStock) || 0,
            imageUrl: (prodValues.initialImageUrl || "").trim(),
          });
          const parsedAttrs = parseAttrText(prodValues.initialAttrText);
          if (parsedAttrs.length > 0) {
            const attrs = await replaceVariantAttributes(
              createdVariant.id,
              parsedAttrs
            );
            createdVariant.attributes = attrs;
          }
          dispatch(upsertVariant(createdVariant));
        }

        broadcastAdminMutation({
          summary: `Sản phẩm mới "${created.name}" vừa được thêm`,
        });
        showSuccess(`Đã tạo sản phẩm "${created.name}" thành công!`);
        clearProdDraft(INITIAL_PRODUCT_DRAFT);
        handleSelectProductToEdit(created);
      }
    } catch (err) {
      if (err.isConflict) {
        setConflictState({
          type: "product",
          id: editingProductId,
          latestServerData: err.latestServerData,
          localDraftData: payload,
        });
      } else {
        showError(err.message);
      }
    } finally {
      setSubmittingProduct(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (
      !window.confirm(
        `Xóa sản phẩm "${product.name}" cùng các biến thể liên quan?`
      )
    ) {
      return;
    }
    try {
      await deleteProduct(product.id);
      dispatch(removeProductLocal(product.id));
      if (editingProductId === product.id) {
        handleResetProductForm();
      }
      broadcastAdminMutation({
        summary: `Đã xóa sản phẩm "${product.name}"`,
      });
      showSuccess(`Đã xóa sản phẩm "${product.name}".`);
    } catch (err) {
      showError(err.message);
    }
  };

  // Variant (SKU) Handlers
  const handleStartEditVariant = (v) => {
    setEditingVariantId(v.id);
    setVariantBaseHash(
      computeSnapshotHash(v, ["sku", "price", "stock", "imageUrl"])
    );
    setVarValues({
      sku: v.sku || "",
      price: String(v.price ?? ""),
      stock: String(v.stock ?? 0),
      imageUrl: v.imageUrl || "",
      attrText: formatAttributesToText(v.attributes),
    });
    setVariantErrors({});
  };

  const handleResetVariantForm = () => {
    clearVarDraft(INITIAL_VARIANT_DRAFT);
    setEditingVariantId(null);
    setVariantBaseHash(null);
    setVariantErrors({});
  };

  const submitVariantForm = async (forceOverwrite = false) => {
    if (!editingProductId) return;
    const errors = validateVariantForm(varValues, variants, editingVariantId);
    if (Object.keys(errors).length > 0) {
      setVariantErrors(errors);
      return;
    }

    const payload = {
      sku: varValues.sku.trim(),
      price: Number(varValues.price),
      stock: Number(varValues.stock),
      imageUrl: (varValues.imageUrl || "").trim(),
    };

    try {
      setSubmittingVariant(true);
      let savedVariant;
      if (editingVariantId) {
        savedVariant = await updateProductVariant(editingVariantId, payload, {
          baseHash: variantBaseHash,
          forceOverwrite,
        });
      } else {
        savedVariant = await createProductVariant(editingProductId, payload);
      }

      const parsedAttrs = parseAttrText(varValues.attrText);
      const updatedAttrs = await replaceVariantAttributes(
        savedVariant.id,
        parsedAttrs
      );
      savedVariant = { ...savedVariant, attributes: updatedAttrs };

      dispatch(upsertVariant(savedVariant));
      broadcastAdminMutation({
        summary: `SKU "${savedVariant.sku}" vừa được cập nhật`,
      });
      showSuccess(
        editingVariantId
          ? `Đã cập nhật SKU "${savedVariant.sku}".`
          : `Đã thêm SKU "${savedVariant.sku}".`
      );
      handleResetVariantForm();
      setConflictState(null);
    } catch (err) {
      if (err.isConflict) {
        setConflictState({
          type: "variant",
          id: editingVariantId,
          latestServerData: err.latestServerData,
          localDraftData: payload,
        });
      } else {
        showError(err.message);
      }
    } finally {
      setSubmittingVariant(false);
    }
  };

  const handleQuickAdjustStock = async (variant, delta) => {
    const nextStock = Math.max(0, (Number(variant.stock) || 0) + delta);
    try {
      const updated = await updateVariantStock(variant.id, nextStock);
      dispatch(upsertVariant(updated));
      broadcastAdminMutation({
        summary: `Tồn kho SKU "${variant.sku}" = ${nextStock}`,
      });
    } catch (err) {
      showError(err.message);
    }
  };

  const handleDeleteVariant = async (variant) => {
    if (!window.confirm(`Xóa mã SKU "${variant.sku}"?`)) return;
    try {
      await deleteProductVariant(variant.id);
      dispatch(removeVariantLocal(variant.id));
      showSuccess(`Đã xóa SKU "${variant.sku}".`);
    } catch (err) {
      showError(err.message);
    }
  };

  // Product Images & Specs Handlers
  const handleAddProductImage = async () => {
    if (!editingProductId || !newImageUrl.trim()) return;
    try {
      const created = await createProductImage(editingProductId, {
        url: newImageUrl.trim(),
      });
      setProductImages((prev) => [...prev, created]);
      setNewImageUrl("");
      showSuccess("Đã thêm hình ảnh sản phẩm.");
    } catch (err) {
      showError(err.message);
    }
  };

  const handleRemoveProductImage = async (imageId) => {
    try {
      await deleteProductImage(imageId);
      setProductImages((prev) => prev.filter((img) => img.id !== imageId));
    } catch (err) {
      showError(err.message);
    }
  };

  const handleSaveSpecifications = async () => {
    if (!editingProductId) return;
    const cleanSpecs = productSpecs.filter(
      (s) => s.name?.trim() && s.value?.trim()
    );
    try {
      setSavingSpecs(true);
      const saved = await replaceProductSpecifications(
        editingProductId,
        cleanSpecs
      );
      setProductSpecs(saved);
      showSuccess("Đã lưu bảng thông số kỹ thuật.");
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingSpecs(false);
    }
  };

  const selectedBrandName = useMemo(() => {
    const b = brands.find((item) => item.id === prodValues.brandId);
    return b ? b.name : "PTECH";
  }, [brands, prodValues.brandId]);

  const currentProductVariants = editingProductId
    ? variantsByProductMap[editingProductId] || []
    : [];

  return (
    <div className="products-page">
      <ConflictModal
        conflict={conflictState}
        onCancel={() => setConflictState(null)}
        onReloadLatest={async () => {
          if (!conflictState) return;
          if (conflictState.type === "product") {
            const latest = await getProductById(conflictState.id);
            dispatch(upsertProduct(latest));
            handleSelectProductToEdit(latest);
          } else if (conflictState.type === "variant") {
            const latest = await getProductVariantById(conflictState.id);
            dispatch(upsertVariant(latest));
            handleStartEditVariant(latest);
          }
          setConflictState(null);
          showSuccess("Đã tải dữ liệu mới nhất từ máy chủ.");
        }}
        onForceOverwrite={() => {
          if (!conflictState) return;
          if (conflictState.type === "product") submitProductForm(true);
          else if (conflictState.type === "variant") submitVariantForm(true);
        }}
      />

      {/* Page Header */}
      <div className="products-page__header">
        <div>
          <h1>Quản lý Sản phẩm, Biến thể SKU & Thông số</h1>
          <p>
            Quy trình 1 bước tinh gọn — tự điền danh mục/thương hiệu, kiểm tra trùng SKU tức thì và lưu nháp tự động.
          </p>
        </div>
        {editingProductId && (
          <Button variant="primary" onClick={handleResetProductForm}>
            <IconPlus size={16} /> Tạo sản phẩm mới
          </Button>
        )}
      </div>

      <div className="products-workspace">
        {/* Left / Main Form Column */}
        <section className="product-editor-card">
          <div className="product-editor-card__head">
            <h2>
              {editingProductId
                ? `Đang chỉnh sửa: ${prodValues.name}`
                : "Tạo Sản phẩm & SKU mới (1 Bước)"}
            </h2>
            {editingProductId && (
              <span className="editing-pill">Chế độ chỉnh sửa</span>
            )}
          </div>

          <DraftBanner
            hasDraft={hasProdDraft}
            draftSavedAt={prodDraftSavedAt}
            onClearDraft={handleResetProductForm}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitProductForm(false);
            }}
            className="product-form"
            noValidate
          >
            <TextField
              name="name"
              label="Tên sản phẩm"
              placeholder="VD: Laptop ASUS ROG Strix G16 2025..."
              value={prodValues.name}
              onChange={(e) => {
                setProdValues((prev) => ({ ...prev, name: e.target.value }));
                setProductErrors((prev) => ({ ...prev, name: "" }));
              }}
              error={productErrors.name}
              required
            />

            {similarProducts.length > 0 && (
              <div className="duplicate-guard-box">
                <strong>
                  Phát hiện {similarProducts.length} sản phẩm tương tự đã có (tránh nhập trùng):
                </strong>
                <ul>
                  {similarProducts.map((p) => (
                    <li key={p.id}>
                      <span>{p.name}</span>
                      <button
                        type="button"
                        onClick={() => handleSelectProductToEdit(p)}
                      >
                        Mở sản phẩm này
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="product-form__row-2">
              <AutocompleteField
                label="Danh mục (Có thể tạo nhanh)"
                placeholder="Gõ tìm hoặc tạo danh mục..."
                options={categoryOptions}
                value={prodValues.categoryId}
                onChange={(val) => {
                  setProdValues((prev) => ({ ...prev, categoryId: val }));
                  setProductErrors((prev) => ({ ...prev, categoryId: "" }));
                }}
                onQuickCreate={handleQuickCreateCategory}
                quickCreateLabel="Tạo danh mục"
                error={productErrors.categoryId}
                required
              />

              <AutocompleteField
                label="Thương hiệu / Hãng (Có thể tạo nhanh)"
                placeholder="Gõ tìm hoặc tạo hãng..."
                options={brandOptions}
                value={prodValues.brandId}
                onChange={(val) => {
                  setProdValues((prev) => ({ ...prev, brandId: val }));
                  setProductErrors((prev) => ({ ...prev, brandId: "" }));
                }}
                onQuickCreate={handleQuickCreateBrand}
                quickCreateLabel="Tạo thương hiệu"
                error={productErrors.brandId}
                required
              />
            </div>

            <div className="product-form__row-2">
              <div className="ptech-field">
                <label className="ptech-field__label">Trạng thái mở bán</label>
                <select
                  className="ptech-field__input"
                  value={prodValues.status}
                  onChange={(e) =>
                    setProdValues((prev) => ({
                      ...prev,
                      status: e.target.value,
                    }))
                  }
                >
                  <option value="ACTIVE">Đang kinh doanh (ACTIVE)</option>
                  <option value="INACTIVE">Tạm ngừng bán (INACTIVE)</option>
                </select>
              </div>

              <TextField
                name="description"
                label="Mô tả ngắn gọn"
                placeholder="Mô tả nổi bật của sản phẩm..."
                value={prodValues.description}
                onChange={(e) =>
                  setProdValues((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
              />
            </div>

            {/* 1-Step Initial SKU Creator when creating a brand new product */}
            {!editingProductId && (
              <div className="initial-sku-box">
                <div className="initial-sku-box__head">
                  <div>
                    <h3>Khởi tạo luôn Mã SKU đầu tiên (Tùy chọn 1 bước)</h3>
                    <p>
                      Giúp tạo xong sản phẩm là có sẵn biến thể SKU và tồn kho để bán ngay.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="sku-suggest-btn"
                    onClick={() => {
                      const suggested = suggestSku(
                        selectedBrandName,
                        prodValues.name || "SP",
                        prodValues.initialAttrText
                      );
                      setProdValues((prev) => ({
                        ...prev,
                        initialSku: suggested,
                      }));
                    }}
                  >
                    ⚡ Gợi ý mã SKU tự động
                  </button>
                </div>

                <div className="product-form__row-3">
                  <TextField
                    name="initialSku"
                    label="Mã SKU"
                    placeholder="VD: ASUS-ROG-G16-16GB"
                    value={prodValues.initialSku}
                    onChange={(e) =>
                      setProdValues((prev) => ({
                        ...prev,
                        initialSku: e.target.value.toUpperCase(),
                      }))
                    }
                    error={
                      initialSkuDuplicate
                        ? "SKU đã tồn tại"
                        : productErrors.initialSku
                    }
                  />

                  <TextField
                    name="initialPrice"
                    type="number"
                    label="Giá bán (VNĐ)"
                    placeholder="VD: 32990000"
                    value={prodValues.initialPrice}
                    onChange={(e) =>
                      setProdValues((prev) => ({
                        ...prev,
                        initialPrice: e.target.value,
                      }))
                    }
                    error={productErrors.initialPrice}
                  />

                  <TextField
                    name="initialStock"
                    type="number"
                    label="Tồn kho ban đầu"
                    value={prodValues.initialStock}
                    onChange={(e) =>
                      setProdValues((prev) => ({
                        ...prev,
                        initialStock: e.target.value,
                      }))
                    }
                    error={productErrors.initialStock}
                  />
                </div>

                <div className="product-form__row-2">
                  <TextField
                    name="initialAttrText"
                    label="Thuộc tính biến thể (Cách nhau dấu phẩy)"
                    placeholder="VD: RAM: 16GB, SSD: 512GB, Màu: Xám"
                    value={prodValues.initialAttrText}
                    onChange={(e) =>
                      setProdValues((prev) => ({
                        ...prev,
                        initialAttrText: e.target.value,
                      }))
                    }
                  />
                  <TextField
                    name="initialImageUrl"
                    label="URL Ảnh đại diện SKU"
                    placeholder="https://..."
                    value={prodValues.initialImageUrl}
                    onChange={(e) =>
                      setProdValues((prev) => ({
                        ...prev,
                        initialImageUrl: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            )}

            <div className="product-form__actions">
              {editingProductId && (
                <Button variant="outline" onClick={handleResetProductForm}>
                  Đóng chỉnh sửa
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                loading={submittingProduct}
              >
                {editingProductId
                  ? "Lưu thông tin sản phẩm"
                  : "Tạo sản phẩm ngay"}
              </Button>
            </div>
          </form>

          {/* When Editing a Product: Inline SKU Manager, Specs & Images */}
          {editingProductId && (
            <div className="product-sub-sections">
              {/* 1. SKU Variants Section */}
              <div className="sub-section-box">
                <div className="sub-section-box__head">
                  <div>
                    <h3>
                      Danh sách Biến thể SKU ({currentProductVariants.length})
                    </h3>
                    <p>
                      Kiểm tra trùng mã SKU tức thì — chỉnh nhanh tồn kho chỉ với 1 chạm.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="sku-suggest-btn"
                    onClick={() => {
                      const suggested = suggestSku(
                        selectedBrandName,
                        prodValues.name,
                        varValues.attrText || `V${currentProductVariants.length + 1}`
                      );
                      setVarValues((prev) => ({ ...prev, sku: suggested }));
                    }}
                  >
                    ⚡ Gợi ý SKU
                  </button>
                </div>

                <DraftBanner
                  hasDraft={hasVarDraft}
                  draftSavedAt={varDraftSavedAt}
                  onClearDraft={handleResetVariantForm}
                />

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitVariantForm(false);
                  }}
                  className="variant-mini-form"
                  noValidate
                >
                  <div className="product-form__row-3">
                    <TextField
                      name="sku"
                      label={editingVariantId ? "Sửa Mã SKU" : "Mã SKU mới"}
                      placeholder="VD: ASUS-G16-32GB"
                      value={varValues.sku}
                      onChange={(e) => {
                        setVarValues((prev) => ({
                          ...prev,
                          sku: e.target.value.toUpperCase(),
                        }));
                        setVariantErrors({});
                      }}
                      error={
                        variantSkuDuplicate
                          ? "SKU đã tồn tại"
                          : variantErrors.sku
                      }
                      required
                    />
                    <TextField
                      name="price"
                      type="number"
                      label="Giá bán (VNĐ)"
                      placeholder="35990000"
                      value={varValues.price}
                      onChange={(e) =>
                        setVarValues((prev) => ({
                          ...prev,
                          price: e.target.value,
                        }))
                      }
                      error={variantErrors.price}
                      required
                    />
                    <TextField
                      name="stock"
                      type="number"
                      label="Tồn kho"
                      value={varValues.stock}
                      onChange={(e) =>
                        setVarValues((prev) => ({
                          ...prev,
                          stock: e.target.value,
                        }))
                      }
                      error={variantErrors.stock}
                      required
                    />
                  </div>

                  <div className="product-form__row-2">
                    <TextField
                      name="attrText"
                      label="Thuộc tính (VD: RAM: 32GB, Màu: Đen)"
                      placeholder="RAM: 32GB, SSD: 1TB"
                      value={varValues.attrText}
                      onChange={(e) =>
                        setVarValues((prev) => ({
                          ...prev,
                          attrText: e.target.value,
                        }))
                      }
                    />
                    <TextField
                      name="imageUrl"
                      label="URL Ảnh biến thể"
                      placeholder="https://..."
                      value={varValues.imageUrl}
                      onChange={(e) =>
                        setVarValues((prev) => ({
                          ...prev,
                          imageUrl: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="variant-mini-form__actions">
                    {editingVariantId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleResetVariantForm}
                      >
                        Hủy sửa SKU
                      </Button>
                    )}
                    <Button
                      type="submit"
                      size="sm"
                      variant="dark"
                      loading={submittingVariant}
                    >
                      <IconPlus size={14} />
                      {editingVariantId ? "Cập nhật SKU" : "Thêm biến thể SKU"}
                    </Button>
                  </div>
                </form>

                {currentProductVariants.length > 0 && (
                  <div className="variants-list-grid">
                    {currentProductVariants.map((v) => (
                      <div key={v.id} className="variant-item-card">
                        <div className="variant-item-card__main">
                          <span className="sku-code-pill">{v.sku}</span>
                          <strong>{formatCurrency(v.price)}</strong>
                          {v.attributes?.length > 0 && (
                            <span className="variant-attrs-line">
                              {formatAttributesToText(v.attributes)}
                            </span>
                          )}
                        </div>

                        <div className="variant-item-card__controls">
                          <div className="quick-stock-stepper">
                            <button
                              type="button"
                              onClick={() => handleQuickAdjustStock(v, -1)}
                              title="Giảm 1 tồn kho"
                            >
                              −
                            </button>
                            <span>Tồn: {v.stock}</span>
                            <button
                              type="button"
                              onClick={() => handleQuickAdjustStock(v, 1)}
                              title="Tăng 1 tồn kho"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            className="row-action-btn"
                            onClick={() => handleStartEditVariant(v)}
                          >
                            <IconEdit size={14} /> Sửa
                          </button>
                          <button
                            type="button"
                            className="row-action-btn is-danger"
                            onClick={() => handleDeleteVariant(v)}
                          >
                            <IconTrash size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Specifications Section with Quick Hardware Suggestions */}
              <div className="sub-section-box">
                <div className="sub-section-box__head">
                  <div>
                    <h3>Thông số kỹ thuật (Có gợi ý tự điền)</h3>
                    <p>Bấm vào thẻ gợi ý bên dưới để chèn nhanh thông số chuẩn</p>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={savingSpecs}
                    onClick={handleSaveSpecifications}
                  >
                    Lưu thông số
                  </Button>
                </div>

                <div className="spec-template-chips">
                  {COMMON_SPEC_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.name}
                      type="button"
                      className="spec-chip"
                      onClick={() => {
                        if (productSpecs.some((s) => s.name === tpl.name)) return;
                        setProductSpecs((prev) => [
                          ...prev,
                          {
                            groupName: tpl.groupName,
                            name: tpl.name,
                            value: "",
                          },
                        ]);
                      }}
                    >
                      + {tpl.name}
                    </button>
                  ))}
                </div>

                <div className="specs-rows">
                  {productSpecs.map((spec, idx) => (
                    <div key={idx} className="spec-row">
                      <input
                        type="text"
                        placeholder="Nhóm (VD: Cấu hình)"
                        value={spec.groupName || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setProductSpecs((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, groupName: val } : s
                            )
                          );
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Tên thông số (VD: CPU)"
                        value={spec.name || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setProductSpecs((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, name: val } : s
                            )
                          );
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Giá trị (VD: Intel Core i7-14650HX)"
                        value={spec.value || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setProductSpecs((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, value: val } : s
                            )
                          );
                        }}
                      />
                      <button
                        type="button"
                        className="row-action-btn is-danger"
                        onClick={() =>
                          setProductSpecs((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Product Gallery Images */}
              <div className="sub-section-box">
                <h3>Hình ảnh bộ sưu tập ({productImages.length})</h3>
                <div className="image-add-bar">
                  <input
                    type="text"
                    placeholder="Dán URL hình ảnh sản phẩm (https://...)"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleAddProductImage}
                  >
                    + Thêm ảnh
                  </Button>
                </div>
                {productImages.length > 0 && (
                  <div className="product-images-strip">
                    {productImages.map((img) => (
                      <div key={img.id} className="product-image-thumb">
                        <img src={img.url} alt="Product" />
                        <button
                          type="button"
                          onClick={() => handleRemoveProductImage(img.id)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Instant Search & Filter Product Catalog */}
        <section className="product-catalog-card">
          <div className="product-catalog-filters">
            <div className="cat-brand-search">
              <IconSearch size={17} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên SP, mã SKU, hãng, danh mục..."
              />
            </div>

            <div className="catalog-filter-pills">
              <select
                value={filterCategoryId}
                onChange={(e) => setFilterCategoryId(e.target.value)}
              >
                <option value="">Tất cả danh mục</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={filterBrandId}
                onChange={(e) => setFilterBrandId(e.target.value)}
              >
                <option value="">Tất cả thương hiệu</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <select
                value={filterStock}
                onChange={(e) => setFilterStock(e.target.value)}
              >
                <option value="all">Mọi mức tồn kho</option>
                <option value="low">Sắp hết hàng (≤ 5)</option>
                <option value="out">Hết hàng (= 0)</option>
              </select>
            </div>
          </div>

          <div className="catalog-summary-bar">
            <span>
              Hiển thị <strong>{filteredProducts.length}</strong> /{" "}
              {products.length} sản phẩm
            </span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="cat-brand-empty">
              Không tìm thấy sản phẩm nào khớp bộ lọc hiện tại.
            </div>
          ) : (
            <div className="catalog-product-list">
              {filteredProducts.map((p) => {
                const pVariants = variantsByProductMap[p.id] || [];
                const totalStock = pVariants.reduce(
                  (sum, v) => sum + (Number(v.stock) || 0),
                  0
                );
                const isSelected = editingProductId === p.id;

                return (
                  <div
                    key={p.id}
                    className={`catalog-product-item ${
                      isSelected ? "is-selected" : ""
                    }`}
                  >
                    <div className="catalog-product-item__top">
                      <div>
                        <div className="catalog-product-badges">
                          <span className="pill-tag">
                            {p.category?.name || "Chưa phân loại"}
                          </span>
                          <span className="pill-tag is-brand">
                            {p.brand?.name || "Ptech"}
                          </span>
                          <span
                            className={`pill-tag ${
                              p.status === "ACTIVE" ? "is-active" : "is-muted"
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                        <h3>{p.name}</h3>
                      </div>

                      <div className="row-actions" style={{ width: "auto" }}>
                        <button
                          type="button"
                          className="row-action-btn"
                          onClick={() => handleSelectProductToEdit(p)}
                        >
                          <IconEdit size={14} />
                          <span>Quản lý / SKU ({pVariants.length})</span>
                        </button>
                        <button
                          type="button"
                          className="row-action-btn is-danger"
                          onClick={() => handleDeleteProduct(p)}
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="catalog-product-skus">
                      {pVariants.length === 0 ? (
                        <span className="no-sku-hint">
                          Chưa có mã SKU — bấm Quản lý để thêm SKU
                        </span>
                      ) : (
                        pVariants.map((v) => (
                          <span
                            key={v.id}
                            className={`mini-sku-tag ${
                              Number(v.stock) <= 5 ? "is-low" : ""
                            }`}
                          >
                            <strong>{v.sku}</strong> • {formatCurrency(v.price)}{" "}
                            • Tồn: {v.stock}
                          </span>
                        ))
                      )}
                      <span className="total-stock-pill">
                        Tổng tồn: <strong>{totalStock}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Products;
