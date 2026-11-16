import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getAllTiers = async () => {
  try {
    const response = await axiosClient.get("/tiers");
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};
