import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";
import { broadcastResourceChange, verifyNoConflict } from "./concurrencyService";

// ---------------- CATEGORIES ----------------
export const getCategories = async () => {
  try {
    const response = await axiosClient.get("/categories");
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getCategoryById = async (id) => {
  try {
    const response = await axiosClient.get(`/categories/${id}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createCategory = async (payload) => {
  try {
    const response = await axiosClient.post("/categories", payload);
    broadcastResourceChange("categories", "create");
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const updateCategory = async (id, payload, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getCategoryById(id),
      baselineHash: options.baselineHash || options.baseHash,
      compareFields: ["name", "slug"],
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.put(`/categories/${id}`, payload);
    broadcastResourceChange("categories", "update", id);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteCategory = async (id) => {
  try {
    await axiosClient.delete(`/categories/${id}`);
    broadcastResourceChange("categories", "delete", id);
  } catch (error) {
    throw parseApiError(error);
  }
};

// ---------------- BRANDS ----------------
export const getBrands = async () => {
  try {
    const response = await axiosClient.get("/brands");
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getBrandById = async (id) => {
  try {
    const response = await axiosClient.get(`/brands/${id}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createBrand = async (payload) => {
  try {
    const response = await axiosClient.post("/brands", payload);
    broadcastResourceChange("brands", "create");
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const updateBrand = async (id, payload, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getBrandById(id),
      baselineHash: options.baselineHash || options.baseHash,
      compareFields: ["name", "slug", "logoUrl"],
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.put(`/brands/${id}`, payload);
    broadcastResourceChange("brands", "update", id);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteBrand = async (id) => {
  try {
    await axiosClient.delete(`/brands/${id}`);
    broadcastResourceChange("brands", "delete", id);
  } catch (error) {
    throw parseApiError(error);
  }
};

// ---------------- PRODUCTS ----------------
export const getProducts = async () => {
  try {
    const response = await axiosClient.get("/products");
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getProductsAdmin = async () => {
  try {
    const response = await axiosClient.get("/products/admin");
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getProductById = async (id) => {
  try {
    const response = await axiosClient.get(`/products/${id}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getProductByIdAdmin = async (id) => {
  try {
    const response = await axiosClient.get(`/products/admin/${id}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createProduct = async (payload) => {
  try {
    const response = await axiosClient.post("/products", payload);
    broadcastResourceChange("products", "create", response.data.result?.id);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const uploadProductFile = async (file, customName) => {
  try {
    const formData = new FormData();
    formData.append("file", file);
    if (customName) {
      formData.append("name", customName);
    }
    const response = await axiosClient.post("/files", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const updateProduct = async (id, payload, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getProductByIdAdmin(id),
      baselineHash: options.baselineHash || options.baseHash,
      compareFields: ["name", "description", "status", "category", "brand"],
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.put(`/products/${id}`, payload);
    broadcastResourceChange("products", "update", id);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteProduct = async (id) => {
  try {
    await axiosClient.delete(`/products/${id}`);
    broadcastResourceChange("products", "delete", id);
  } catch (error) {
    throw parseApiError(error);
  }
};

// ---------------- PRODUCT VARIANTS (SKU) ----------------
export const getProductVariants = async () => {
  try {
    const response = await axiosClient.get("/product-variants");
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createProductVariant = async (productId, payload) => {
  try {
    const response = await axiosClient.post(
      `/product-variants/product/${productId}`,
      payload
    );
    broadcastResourceChange("products", "variant-create", productId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createVariant = createProductVariant;

export const getProductVariantById = async (variantId) => {
  try {
    const response = await axiosClient.get(`/product-variants/${variantId}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getVariantById = getProductVariantById;

export const updateProductVariant = async (variantId, payload, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getProductVariantById(variantId),
      baselineHash: options.baselineHash || options.baseHash,
      compareFields: ["sku", "price", "stock", "imageUrl", "attributes"],
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.put(
      `/product-variants/${variantId}`,
      payload
    );
    broadcastResourceChange("products", "variant-update", variantId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const updateVariant = updateProductVariant;

export const updateVariantStock = async (variantId, stock, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getProductVariantById(variantId),
      baselineHash: options.baselineHash || options.baseHash,
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.patch(
      `/product-variants/${variantId}/stock?stock=${encodeURIComponent(stock)}`
    );
    broadcastResourceChange("products", "stock-update", variantId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteProductVariant = async (variantId) => {
  try {
    await axiosClient.delete(`/product-variants/${variantId}`);
    broadcastResourceChange("products", "variant-delete", variantId);
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteVariant = deleteProductVariant;

// ---------------- VARIANT ATTRIBUTES ----------------
export const createVariantAttributes = async (variantId, attributes) => {
  try {
    const response = await axiosClient.post(
      `/variant-attributes/variant/${variantId}`,
      { attributes }
    );
    broadcastResourceChange("products", "attributes-create", variantId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const replaceVariantAttributes = async (variantId, attributes) => {
  try {
    const response = await axiosClient.put(
      `/variant-attributes/variant/${variantId}`,
      { attributes }
    );
    broadcastResourceChange("products", "attributes-update", variantId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

// ---------------- PRODUCT IMAGES ----------------
export const getProductImagesByProduct = async (productId) => {
  try {
    const response = await axiosClient.get(
      `/product-images/product/${productId}`
    );
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createProductImage = async (productId, payload) => {
  try {
    const body = typeof payload === "string" ? { url: payload } : payload;
    const response = await axiosClient.post(
      `/product-images/product/${productId}`,
      body
    );
    broadcastResourceChange("products", "image-add", productId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const addProductImage = createProductImage;

export const deleteProductImage = async (imageId) => {
  try {
    await axiosClient.delete(`/product-images/${imageId}`);
    broadcastResourceChange("products", "image-delete", imageId);
  } catch (error) {
    throw parseApiError(error);
  }
};

// ---------------- PRODUCT SPECIFICATIONS ----------------
export const getProductSpecificationsByProduct = async (productId) => {
  try {
    const response = await axiosClient.get(
      `/product-specifications/product/${productId}`
    );
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createProductSpecifications = async (productId, specifications) => {
  try {
    const response = await axiosClient.post(
      `/product-specifications/product/${productId}`,
      { specifications }
    );
    broadcastResourceChange("products", "specs-create", productId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const replaceProductSpecifications = async (productId, specifications) => {
  try {
    const response = await axiosClient.put(
      `/product-specifications/product/${productId}`,
      { specifications }
    );
    broadcastResourceChange("products", "specs-update", productId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

const catalogService = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getBrands,
  getBrandById,
  createBrand,
  updateBrand,
  deleteBrand,
  getProducts,
  getProductsAdmin,
  getProductById,
  getProductByIdAdmin,
  createProduct,
  uploadProductFile,
  updateProduct,
  deleteProduct,
  getProductVariants,
  createProductVariant,
  createVariant,
  getProductVariantById,
  getVariantById,
  updateProductVariant,
  updateVariant,
  updateVariantStock,
  deleteProductVariant,
  deleteVariant,
  createVariantAttributes,
  replaceVariantAttributes,
  getProductImagesByProduct,
  createProductImage,
  addProductImage,
  deleteProductImage,
  getProductSpecificationsByProduct,
  createProductSpecifications,
  replaceProductSpecifications,
};

export default catalogService;
