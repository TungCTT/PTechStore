import { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getAllBrands = async () => {
  try {
    const response = await axiosPublic.get("/brands");
    return response.data?.result || [];
  } catch (err) {
    try {
      const fallbackRes = await axiosPublic.get("/products/filter-price", {
        params: { page: 0, size: 200 },
      });
      const products = fallbackRes.data?.result?.content || [];
      const map = new Map();
      products.forEach((p) => {
        if (p.brand?.id && !map.has(p.brand.id)) {
          map.set(p.brand.id, p.brand);
        }
      });
      return Array.from(map.values());
    } catch {
      throw parseApiError(err);
    }
  }
};

export const getBrandById = async (brandId) => {
  try {
    const response = await axiosPublic.get(`/brands/${brandId}`);
    return response.data?.result;
  } catch (err) {
    const all = await getAllBrands().catch(() => []);
    const found = all.find((b) => String(b.id) === String(brandId));
    if (found) return found;
    throw parseApiError(err);
  }
};

