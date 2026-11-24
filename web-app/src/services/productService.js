import { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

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
