import { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getAllCategories = async () => {
  try {
    const response = await axiosPublic.get("/categories");
    return response.data?.result || [];
  } catch (err) {
    try {
      const fallbackRes = await axiosPublic.get("/products/filter-price", {
        params: { page: 0, size: 200 },
      });
      const products = fallbackRes.data?.result?.content || [];
      const map = new Map();
      products.forEach((p) => {
        if (p.category?.id && !map.has(p.category.id)) {
          map.set(p.category.id, p.category);
        }
      });
      return Array.from(map.values());
    } catch {
      throw parseApiError(err);
    }
  }
};

export const getCategoryById = async (categoryId) => {
  try {
    const response = await axiosPublic.get(`/categories/${categoryId}`);
    return response.data?.result;
  } catch (err) {
    const all = await getAllCategories().catch(() => []);
    const found = all.find((c) => String(c.id) === String(categoryId));
    if (found) return found;
    throw parseApiError(err);
  }
};

