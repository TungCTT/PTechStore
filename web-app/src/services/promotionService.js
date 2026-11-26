import { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getActivePromotions = async () => {
  try {
    const response = await axiosPublic.get("/promotions/active");
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};
