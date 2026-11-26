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

export const getMyTier = async () => {
  try {
    const response = await axiosClient.get("/user-tiers/my-tier");
    return response.data?.result || null;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getMyPointHistory = async () => {
  try {
    const response = await axiosClient.get("/user-tiers/my-point-history");
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};
