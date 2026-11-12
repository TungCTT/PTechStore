import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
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
import { applyConditions } from "../../utils/filterConditions";
import { exportRowsToCsv } from "../../utils/exportCsv";
import { validateProductForm, validateVariantForm } from "../../utils/validators";
import FilterBar from "../../components/common/FilterBar/FilterBar";
import DataTable from "../../components/common/DataTable/DataTable";
import TextField from "../../components/common/TextField/TextField";
import AutocompleteField from "../../components/common/AutocompleteField/AutocompleteField";
import Button from "../../components/common/Button/Button";
import DraftBanner from "../../components/common/DraftBanner/DraftBanner";
import ConflictModal from "../../components/common/ConflictModal/ConflictModal";
import { IconPlus, IconEdit, IconTrash } from "../../components/common/Icons/Icons";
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
  initialSku: "",
  initialPrice: "",
  initialStock: "10",
  initialImageUrl: "",
  initialAttrText: "",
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
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    isFormTabActive,
    openFormTab,
    closeFormTab,
  } = useOutletContext();
  const { products, variants, categories, brands } = useAppSelector(
    (state) => state.adminData
  );
  const { showSuccess, showError } = useNotification();

  // Trạng thái bộ lọc kiểu Factumsoft
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedCategoryChips, setSelectedCategoryChips] = useState([]);
  const [onlyLowStock, setOnlyLowStock] = useState(
    searchParams.get("stock") === "low"
  );
  const [advConditions, setAdvConditions] = useState({});
  const [selectedProductIds, setSelectedProductIds] = useState([]);

  // Trạng thái Form Thêm/Sửa (hiển thị trong Tab mới)
  const [editingProductId, setEditingProductId] = useState(null);
  const [productBaseHash, setProductBaseHash] = useState(null);
  const [productErrors, setProductErrors] = useState({});
  const [submittingProduct, setSubmittingProduct] = useState(false);
  const [conflictState, setConflictState] = useState(null);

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

  // Quản lý SKU trong tab Sửa sản phẩm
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

  const [productImages, setProductImages] = useState([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [productSpecs, setProductSpecs] = useState([]);
  const [savingSpecs, setSavingSpecs] = useState(false);

  const variantsByProductMap = useMemo(() => {
    const map = {};
    variants.forEach((v) => {
      if (!map[v.productId]) map[v.productId] = [];
      map[v.productId].push(v);
    });
    return map;
  }, [variants]);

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

  // Mở Tab Tạo mới hoặc Sửa Sản phẩm
  const handleOpenCreateTab = useCallback(
    (prefill = null) => {
      setEditingProductId(null);
      setProductBaseHash(null);
      setProductErrors({});
      setEditingVariantId(null);
      if (prefill) {
        setProdValues({
          ...INITIAL_PRODUCT_DRAFT,
          ...prefill,
        });
      }
      openFormTab("#Thêm Sản phẩm");
    },
    [openFormTab, setProdValues]
  );

  const handleOpenEditTab = useCallback(
    (product) => {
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
      openFormTab(`#${product.name.slice(0, 22)}`);
    },
    [clearVarDraft, openFormTab, setProdValues]
  );

  // Hỗ trợ mở từ URL (?mode=create hoặc ?editId=...)
  useEffect(() => {
    const mode = searchParams.get("mode");
    const editId = searchParams.get("editId");
    if (mode === "create") {
      handleOpenCreateTab();
    } else if (editId) {
      const target = products.find((p) => p.id === editId);
      if (target) {
        handleOpenEditTab(target);
        const next = new URLSearchParams(searchParams);
        next.delete("editId");
        setSearchParams(next, { replace: true });
      }
    }
  }, [
    searchParams,
    products,
    handleOpenCreateTab,
    handleOpenEditTab,
    setSearchParams,
  ]);

  // Nạp hình ảnh & thông số khi mở sửa 1 sản phẩm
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

  // Cấu hình các trường lọc nâng cao 2 cột
  const advancedFilterFields = useMemo(
    () => [
      {
        key: "sku",
        label: "SKU Code",
        type: "text",
        placeholder: "VD: ASUS-ROG, 16GB...",
        getValue: (p) =>
          (variantsByProductMap[p.id] || []).map((v) => v.sku).join(" "),
      },
      {
        key: "brandId",
        label: "Brand (Hãng)",
        type: "select",
        options: brands.map((b) => ({ value: b.id, label: b.name })),
        getValue: (p) => p.brand?.id || "",
      },
      {
        key: "totalStock",
        label: "Total Stock",
        type: "number",
        placeholder: "10",
        getValue: (p) =>
          (variantsByProductMap[p.id] || []).reduce(
            (s, v) => s + (Number(v.stock) || 0),
            0
          ),
      },
      {
        key: "minPrice",
        label: "Min Price (VNĐ)",
        type: "number",
        placeholder: "15000000",
        getValue: (p) => {
          const list = variantsByProductMap[p.id] || [];
          if (list.length === 0) return 0;
          return Math.min(...list.map((v) => Number(v.price) || 0));
        },
      },
    ],
    [brands, variantsByProductMap]
  );

  // Lọc danh sách sản phẩm
  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    const base = products.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (
        selectedCategoryChips.length > 0 &&
        !selectedCategoryChips.includes(p.category?.id)
      ) {
        return false;
      }
      const pVars = variantsByProductMap[p.id] || [];
      if (onlyLowStock) {
        const hasLow =
          pVars.length === 0 || pVars.some((v) => Number(v.stock) <= 5);
        if (!hasLow) return false;
      }
      if (!q) return true;
      const matchName = normalizeSearchText(p.name).includes(q);
      const matchDesc = normalizeSearchText(p.description || "").includes(q);
      const matchCat = normalizeSearchText(p.category?.name || "").includes(q);
      const matchBrand = normalizeSearchText(p.brand?.name || "").includes(q);
      const matchSku = pVars.some((v) =>
        normalizeSearchText(v.sku).includes(q)
      );
      return matchName || matchDesc || matchCat || matchBrand || matchSku;
    });

    return applyConditions(base, advConditions, advancedFilterFields);
  }, [
    products,
    statusFilter,
    selectedCategoryChips,
    onlyLowStock,
    searchQuery,
    variantsByProductMap,
    advConditions,
    advancedFilterFields,
  ]);

  // Kiểm tra trùng tên sản phẩm & trùng SKU theo thời gian thực
  const similarProducts = useMemo(() => {
    const q = normalizeSearchText(prodValues.name);
    if (!q || q.length < 3) return [];
    return products
      .filter(
        (p) =>
          p.id !== editingProductId && normalizeSearchText(p.name).includes(q)
      )
      .slice(0, 4);
  }, [prodValues.name, products, editingProductId]);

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

  // Tạo nhanh Danh mục / Thương hiệu ngay trong Autocomplete
  const handleQuickCreateCategory = async (name) => {
    try {
      const created = await createCategory({ name, slug: slugify(name) });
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

  // Lưu Sản phẩm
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
        showSuccess(`Đã cập nhật sản phẩm "${updated.name}".`);
        setConflictState(null);
      } else {
        const created = await createProduct(payload);
        dispatch(upsertProduct(created));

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
          summary: `Sản phẩm mới "${created.name}" vừa được tạo`,
        });
        showSuccess(`Đã tạo sản phẩm "${created.name}".`);
        clearProdDraft(INITIAL_PRODUCT_DRAFT);
        handleOpenEditTab(created);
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

  // Xóa hàng loạt hoặc 1 sản phẩm từ thanh công cụ
  const handleDeleteSelectedProducts = async () => {
    if (selectedProductIds.length === 0) return;
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa ${selectedProductIds.length} sản phẩm đã chọn?`
      )
    ) {
      return;
    }

    try {
      for (const id of selectedProductIds) {
        await deleteProduct(id);
        dispatch(removeProductLocal(id));
      }
      setSelectedProductIds([]);
      broadcastAdminMutation({
        summary: `Đã xóa ${selectedProductIds.length} sản phẩm`,
      });
      showSuccess(`Đã xóa ${selectedProductIds.length} sản phẩm.`);
    } catch (err) {
      showError(err.message);
    }
  };

  // Quản lý Biến thể SKU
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
        summary: `SKU "${savedVariant.sku}" vừa được lưu`,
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

  const handleQuickAdjustStock = useCallback(
    async (variant, delta) => {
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
    },
    [dispatch, showError]
  );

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

  // Cấu hình cột bảng theo đúng mẫu Factumsoft
  const tableColumns = useMemo(
    () => [
      {
        key: "name",
        title: "Name",
        width: "22%",
        sortValue: (p) => p.name,
        exportValue: (p) => p.name,
        render: (p) => (
          <button
            type="button"
            className="text-link"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenEditTab(p);
            }}
          >
            {p.name}
          </button>
        ),
      },
      {
        key: "description",
        title: "Description",
        width: "22%",
        sortValue: (p) => p.description || "",
        exportValue: (p) => p.description || "",
        render: (p) => (
          <span className="cell-ellipsis">
            {p.description || "Sản phẩm chính hãng Ptech"}
          </span>
        ),
      },
      {
        key: "active",
        title: "Active",
        width: "70px",
        sortValue: (p) => (p.status === "ACTIVE" ? "yes" : "no"),
        exportValue: (p) => (p.status === "ACTIVE" ? "yes" : "no"),
        render: (p) => (p.status === "ACTIVE" ? "yes" : "no"),
      },
      {
        key: "category",
        title: "Category",
        width: "12%",
        sortValue: (p) => p.category?.name || "",
        exportValue: (p) => p.category?.name || "",
        render: (p) => p.category?.name || "—",
      },
      {
        key: "brand",
        title: "Brand",
        width: "10%",
        sortValue: (p) => p.brand?.name || "",
        exportValue: (p) => p.brand?.name || "",
        render: (p) => p.brand?.name || "—",
      },
      {
        key: "skus",
        title: "SKUs & Price",
        width: "20%",
        sortable: false,
        exportValue: (p) =>
          (variantsByProductMap[p.id] || [])
            .map((v) => `${v.sku} (${v.stock})`)
            .join("; "),
        render: (p) => {
          const list = variantsByProductMap[p.id] || [];
          if (list.length === 0) {
            return (
              <button
                type="button"
                className="text-link"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenEditTab(p);
                }}
              >
                + Thêm SKU
              </button>
            );
          }
          return (
            <div className="sku-inline-list">
              {list.slice(0, 2).map((v) => (
                <span key={v.id} className="sku-chip">
                  <strong className="mono">{v.sku}</strong> ({formatCurrency(v.price)})
                  <span className="sku-chip__stepper">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickAdjustStock(v, -1);
                      }}
                    >
                      −
                    </button>
                    <b>{v.stock}</b>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleQuickAdjustStock(v, 1);
                      }}
                    >
                      +
                    </button>
                  </span>
                </span>
              ))}
              {list.length > 2 && (
                <span className="text-muted">+{list.length - 2} SKU</span>
              )}
            </div>
          );
        },
      },
      {
        key: "totalStock",
        title: "Total Stock",
        width: "90px",
        sortValue: (p) =>
          (variantsByProductMap[p.id] || []).reduce(
            (s, v) => s + (Number(v.stock) || 0),
            0
          ),
        exportValue: (p) =>
          (variantsByProductMap[p.id] || []).reduce(
            (s, v) => s + (Number(v.stock) || 0),
            0
          ),
        render: (p) => {
          const total = (variantsByProductMap[p.id] || []).reduce(
            (s, v) => s + (Number(v.stock) || 0),
            0
          );
          return (
            <span
              className={`status-tag ${
                total <= 0
                  ? "tone-danger"
                  : total <= 5
                  ? "tone-warning"
                  : "tone-success"
              }`}
            >
              {total}
            </span>
          );
        },
      },
    ],
    [handleOpenEditTab, handleQuickAdjustStock, variantsByProductMap]
  );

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
            handleOpenEditTab(latest);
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

      {/* CHẾ ĐỘ 1: TAB DANH SÁCH CHÍNH (#Sản phẩm(Main)) */}
      {!isFormTabActive && (
        <>
          <FilterBar
            searchLabel="Search in Name, SKU, Brand columns"
            searchPlaceholder="Search"
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            statusLabel="Status"
            statusOptions={[
              { value: "ACTIVE", label: "Active (yes)" },
              { value: "INACTIVE", label: "Inactive (no)" },
            ]}
            statusValue={statusFilter}
            onStatusChange={setStatusFilter}
            chipLabel="Category"
            chipOptions={categories.map((c) => ({
              value: c.id,
              label: c.name,
            }))}
            selectedChips={selectedCategoryChips}
            onChipsChange={setSelectedCategoryChips}
            toggleLabel="Low Stock (≤ 5)"
            toggleChecked={onlyLowStock}
            onToggleChange={setOnlyLowStock}
            advancedFields={advancedFilterFields}
            conditions={advConditions}
            onConditionChange={(key, nextVal) =>
              setAdvConditions((prev) => ({ ...prev, [key]: nextVal }))
            }
            onClearConditions={() => setAdvConditions({})}
            onClearAll={() => {
              setSearchQuery("");
              setStatusFilter("");
              setSelectedCategoryChips([]);
              setOnlyLowStock(false);
              setAdvConditions({});
            }}
          />

          <DataTable
            columns={tableColumns}
            rows={filteredProducts}
            selectedIds={selectedProductIds}
            onSelectionChange={setSelectedProductIds}
            activeRowId={editingProductId}
            onAdd={() => handleOpenCreateTab()}
            onEditSelected={() => {
              const target = products.find(
                (p) => p.id === selectedProductIds[0]
              );
              if (target) handleOpenEditTab(target);
            }}
            onDeleteSelected={handleDeleteSelectedProducts}
            onDuplicateSelected={() => {
              const target = products.find(
                (p) => p.id === selectedProductIds[0]
              );
              if (target) {
                handleOpenCreateTab({
                  name: `${target.name} (Copy)`,
                  description: target.description || "",
                  status: target.status || "ACTIVE",
                  categoryId: target.category?.id || "",
                  brandId: target.brand?.id || "",
                });
              }
            }}
            onViewSelected={() => {
              const target = products.find(
                (p) => p.id === selectedProductIds[0]
              );
              if (target) handleOpenEditTab(target);
            }}
            onExportCsv={() =>
              exportRowsToCsv("ptech_products", tableColumns, filteredProducts)
            }
            emptyText="Không tìm thấy sản phẩm nào khớp điều kiện lọc."
          />
        </>
      )}

      {/* CHẾ ĐỘ 2: TAB MỚI KHI BẤM THÊM / SỬA */}
      {isFormTabActive && (
        <div className="form-tab-sheet">
          <div className="form-tab-head">
            <div>
              <h2>
                {editingProductId
                  ? `Edit Product: ${prodValues.name}`
                  : "Create New Product & Initial SKU (1-Step)"}
              </h2>
              <p>
                Tự điền Danh mục/Hãng, kiểm tra trùng mã SKU tức thì và tự động lưu nháp.
              </p>
            </div>
            <div className="form-tab-head__actions">
              {editingProductId && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenCreateTab()}
                >
                  + Chuyển sang Tạo mới
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={closeFormTab}>
                ← Quay lại #Sản phẩm(Main)
              </Button>
            </div>
          </div>

          <DraftBanner
            hasDraft={hasProdDraft}
            draftSavedAt={prodDraftSavedAt}
            onClearDraft={() => {
              clearProdDraft(INITIAL_PRODUCT_DRAFT);
              setProductErrors({});
            }}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitProductForm(false);
            }}
            className="form-grid"
            noValidate
          >
            <div className="form-row-2">
              <TextField
                name="name"
                label="Product Name"
                value={prodValues.name}
                onChange={(e) => {
                  setProdValues((prev) => ({ ...prev, name: e.target.value }));
                  setProductErrors((prev) => ({ ...prev, name: "" }));
                }}
                error={productErrors.name}
                required
              />

              <div className="ptech-field">
                <label className="ptech-field__label">Active Status</label>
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
                  <option value="ACTIVE">ACTIVE (yes)</option>
                  <option value="INACTIVE">INACTIVE (no)</option>
                </select>
              </div>
            </div>

            {similarProducts.length > 0 && (
              <div className="duplicate-guard-box">
                <strong>
                  Cảnh báo tránh nhập trùng ({similarProducts.length} sản phẩm tương tự đã có):
                </strong>
                <ul>
                  {similarProducts.map((p) => (
                    <li key={p.id}>
                      <span>{p.name}</span>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => handleOpenEditTab(p)}
                      >
                        Mở sản phẩm này
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="form-row-2">
              <AutocompleteField
                label="Category (Gõ tìm hoặc + Tạo nhanh)"
                placeholder="Chọn hoặc tạo danh mục..."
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
                label="Brand (Gõ tìm hoặc + Tạo nhanh)"
                placeholder="Chọn hoặc tạo thương hiệu..."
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

            <TextField
              name="description"
              label="Description"
              placeholder="Mô tả chi tiết sản phẩm..."
              value={prodValues.description}
              onChange={(e) =>
                setProdValues((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              multiline
              rows={2}
            />

            {/* Khởi tạo luôn SKU đầu tiên khi tạo mới sản phẩm */}
            {!editingProductId && (
              <div className="sub-panel">
                <div className="sub-panel__head">
                  <div>
                    <h3>Initial SKU Variant (Tạo luôn SKU trong 1 bước)</h3>
                    <p>
                      Có thể nhập luôn mã SKU đầu tiên ngay tại đây hoặc để trống và thêm sau.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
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
                    ⚡ Gợi ý mã SKU
                  </Button>
                </div>

                <div className="form-row-3">
                  <TextField
                    name="initialSku"
                    label="SKU Code"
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
                    label="Unit Price (VNĐ)"
                    placeholder="32990000"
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
                    label="Initial Stock"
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

                <div className="form-row-2">
                  <TextField
                    name="initialAttrText"
                    label="Attributes (Cách nhau dấu phẩy)"
                    placeholder="RAM: 16GB, SSD: 512GB, Màu: Đen"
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
                    label="SKU Image URL"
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

            <div className="form-actions">
              <Button
                type="submit"
                variant="primary"
                loading={submittingProduct}
              >
                {editingProductId ? "SAVE PRODUCT" : "CREATE PRODUCT"}
              </Button>
              <Button variant="outline" onClick={closeFormTab}>
                CANCEL
              </Button>
            </div>
          </form>

          {/* Quản lý SKU, Thông số, Hình ảnh khi đang ở Tab Sửa Sản phẩm */}
          {editingProductId && (
            <div className="edit-extras">
              {/* 1. Biến thể SKU */}
              <div className="sub-panel">
                <div className="sub-panel__head">
                  <div>
                    <h3>
                      Product Variants / SKUs ({currentProductVariants.length})
                    </h3>
                    <p>
                      Kiểm tra trùng mã SKU tức thì — chỉnh nhanh tồn kho trực tiếp trên bảng.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const suggested = suggestSku(
                        selectedBrandName,
                        prodValues.name,
                        varValues.attrText ||
                          `V${currentProductVariants.length + 1}`
                      );
                      setVarValues((prev) => ({ ...prev, sku: suggested }));
                    }}
                  >
                    ⚡ Gợi ý SKU
                  </Button>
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
                  className="form-grid"
                  noValidate
                >
                  <div className="form-row-3">
                    <TextField
                      name="sku"
                      label={editingVariantId ? "Edit SKU Code" : "New SKU Code"}
                      placeholder="ASUS-G16-32GB"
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
                      label="Price (VNĐ)"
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
                      label="Stock"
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

                  <div className="form-row-2">
                    <TextField
                      name="attrText"
                      label="Attributes (RAM: 32GB, Màu: Đen)"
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
                      label="Image URL"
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

                  <div className="form-actions">
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      loading={submittingVariant}
                    >
                      <IconPlus size={12} />
                      {editingVariantId ? "UPDATE SKU" : "ADD SKU"}
                    </Button>
                    {editingVariantId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleResetVariantForm}
                      >
                        CANCEL SKU EDIT
                      </Button>
                    )}
                  </div>
                </form>

                {currentProductVariants.length > 0 && (
                  <div className="dt-scroll">
                    <table className="dt-table">
                      <thead>
                        <tr>
                          <th>SKU</th>
                          <th>Price</th>
                          <th>Attributes</th>
                          <th>Stock</th>
                          <th style={{ width: 110 }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentProductVariants.map((v) => (
                          <tr key={v.id}>
                            <td className="mono">
                              <strong>{v.sku}</strong>
                            </td>
                            <td>{formatCurrency(v.price)}</td>
                            <td>{formatAttributesToText(v.attributes) || "—"}</td>
                            <td>
                              <span className="sku-chip__stepper">
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdjustStock(v, -1)}
                                >
                                  −
                                </button>
                                <b>{v.stock}</b>
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdjustStock(v, 1)}
                                >
                                  +
                                </button>
                              </span>
                            </td>
                            <td>
                              <div className="dt-tools">
                                <button
                                  type="button"
                                  className="dt-tool-btn"
                                  onClick={() => handleStartEditVariant(v)}
                                  data-tooltip="Edit SKU"
                                >
                                  <IconEdit size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="dt-tool-btn"
                                  onClick={() => handleDeleteVariant(v)}
                                  data-tooltip="Delete SKU"
                                >
                                  <IconTrash size={12} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 2. Thông số kỹ thuật */}
              <div className="sub-panel">
                <div className="sub-panel__head">
                  <div>
                    <h3>Specifications (Thông số kỹ thuật)</h3>
                    <p>Bấm chọn nhãn gợi ý để thêm dòng thông số nhanh</p>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={savingSpecs}
                    onClick={handleSaveSpecifications}
                  >
                    SAVE SPECIFICATIONS
                  </Button>
                </div>

                <div className="spec-chips">
                  {COMMON_SPEC_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.name}
                      type="button"
                      className="spec-chip"
                      onClick={() => {
                        if (productSpecs.some((s) => s.name === tpl.name))
                          return;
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

                <div className="spec-list">
                  {productSpecs.map((spec, idx) => (
                    <div key={idx} className="spec-row">
                      <input
                        type="text"
                        placeholder="Group (VD: Cấu hình)"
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
                        placeholder="Name (VD: CPU)"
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
                        placeholder="Value (VD: Intel Core i7-14650HX)"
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
                        className="dt-tool-btn"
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

              {/* 3. Hình ảnh bộ sưu tập */}
              <div className="sub-panel">
                <h3>Gallery Images ({productImages.length})</h3>
                <div className="img-add">
                  <input
                    type="text"
                    placeholder="https://..."
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleAddProductImage}
                  >
                    + ADD IMAGE
                  </Button>
                </div>
                {productImages.length > 0 && (
                  <div className="img-strip">
                    {productImages.map((img) => (
                      <div key={img.id} className="img-thumb">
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
        </div>
      )}
    </div>
  );
}

export default Products;
