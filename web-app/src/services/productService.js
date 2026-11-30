import axiosClient, { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

const RECENT_PRODUCTS_KEY = "ptech_recent_product_ids";
const MAX_RECENT_PRODUCTS = 8;

export const recordRecentlyViewedProduct = (productId) => {
  if (!productId) return;
  try {
    const idStr = String(productId).trim();
    if (!idStr) return;
    const raw = localStorage.getItem(RECENT_PRODUCTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed.filter((x) => x !== idStr) : [];
    const next = [idStr, ...list].slice(0, MAX_RECENT_PRODUCTS);
    localStorage.setItem(RECENT_PRODUCTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
};

export const getRecentlyViewedProductIds = () => {
  try {
    const raw = localStorage.getItem(RECENT_PRODUCTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const getRecommendedProducts = async (recentIds = [], limit = 5) => {
  try {
    const params = { limit };
    if (Array.isArray(recentIds) && recentIds.length > 0) {
      params.recentIds = recentIds.join(",");
    }
    const response = await axiosClient.get("/products/recommended", { params });
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getFeaturedProducts = async (categoryId, limit = 8) => {
  try {
    const params = { limit };
    if (categoryId) params.categoryId = categoryId;
    const response = await axiosPublic.get("/products/featured", { params });
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getRelatedProducts = async (productId, limit = 4) => {
  try {
    const response = await axiosPublic.get(`/products/${productId}/related`, {
      params: { limit },
    });
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getProductById = async (productId) => {
  try {
    const response = await axiosPublic.get(`/products/${productId}`);
    return response.data?.result;
  } catch (err) {
    // Fallback sang /products/filter-price (không bị dính lỗi Redis cache 400 của /products/{id})
    try {
      const fallbackRes = await axiosPublic.get("/products/filter-price", {
        params: { page: 0, size: 200 },
      });
      const list = fallbackRes.data?.result?.content || [];
      const matched = list.find((item) => String(item.id) === String(productId));
      if (matched) return matched;
    } catch {
      // Bỏ qua nếu fallback cũng lỗi
    }
    throw parseApiError(err);
  }
};

export const getAllProducts = async () => {
  try {
    const response = await axiosPublic.get("/products");
    return response.data?.result || [];
  } catch {
    try {
      const fallbackRes = await axiosPublic.get("/products/filter-price", {
        params: { page: 0, size: 200 },
      });
      return fallbackRes.data?.result?.content || [];
    } catch (fallbackErr) {
      throw parseApiError(fallbackErr);
    }
  }
};

export const searchProducts = async (params = {}) => {
  try {
    const response = await axiosPublic.get("/products/search", { params });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const filterProductsByPrice = async (params = {}) => {
  try {
    const response = await axiosPublic.get("/products/filter-price", { params });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const esSearchProducts = async (params = {}) => {
  try {
    const response = await axiosPublic.get("/products/es/search", { params });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const esSuggestProducts = async (keyword, limit = 6) => {
  try {
    const response = await axiosPublic.get("/products/es/suggest", {
      params: { keyword, limit },
    });
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};
