import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getAvailableVouchers = async () => {
  try {
    const response = await axiosClient.get("/vouchers/available");
    return response.data?.result || [];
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
