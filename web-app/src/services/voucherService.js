import axiosClient, { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getAvailableVouchers = async () => {
  try {
    const response = await axiosPublic.get("/vouchers/available");
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getMyVouchers = async () => {
  try {
    const response = await axiosClient.get("/vouchers/my-vouchers");
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const collectVoucher = async (code) => {
  try {
    const normalized = String(code || "").trim().toUpperCase();
    const response = await axiosClient.post(
      `/vouchers/${encodeURIComponent(normalized)}/collect`
    );
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const previewVoucherDiscount = async ({ code, subtotal }) => {
  try {
    const response = await axiosClient.get("/vouchers/preview", {
      params: {
        code: String(code || "").trim(),
        subtotal,
      },
    });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};
