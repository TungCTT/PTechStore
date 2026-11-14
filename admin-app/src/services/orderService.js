import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";
import { broadcastResourceChange, verifyNoConflict } from "./concurrencyService";

export const getOrders = async (status) => {
  try {
    const params = status ? { status } : undefined;
    const response = await axiosClient.get("/orders", { params });
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getOrderById = async (orderId) => {
  try {
    const response = await axiosClient.get(`/orders/${orderId}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const updateOrderStatus = async (orderId, payload, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getOrderById(orderId),
      baselineHash: options.baselineHash || options.baseHash,
      compareFields: ["status", "paymentStatus"],
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.patch(
      `/orders/${orderId}/status`,
      payload
    );
    broadcastResourceChange("orders", "status-update", orderId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

// ---------------- VOUCHERS ----------------
export const getVouchers = async () => {
  try {
    const response = await axiosClient.get("/vouchers");
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getVoucherById = async (voucherId) => {
  try {
    const response = await axiosClient.get(`/vouchers/${voucherId}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createVoucher = async (payload) => {
  try {
    const response = await axiosClient.post("/vouchers", payload);
    broadcastResourceChange("vouchers", "create");
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const updateVoucher = async (voucherId, payload, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getVoucherById(voucherId),
      baselineHash: options.baselineHash || options.baseHash,
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.put(`/vouchers/${voucherId}`, payload);
    broadcastResourceChange("vouchers", "update", voucherId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteVoucher = async (voucherId) => {
  try {
    await axiosClient.delete(`/vouchers/${voucherId}`);
    broadcastResourceChange("vouchers", "delete", voucherId);
  } catch (error) {
    throw parseApiError(error);
  }
};

// ---------------- PROMOTIONS ----------------
export const getPromotions = async () => {
  try {
    const response = await axiosClient.get("/promotions");
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createPromotion = async (payload) => {
  try {
    const response = await axiosClient.post("/promotions", payload);
    broadcastResourceChange("promotions", "create");
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deletePromotion = async (promotionId) => {
  try {
    await axiosClient.delete(`/promotions/${promotionId}`);
    broadcastResourceChange("promotions", "delete", promotionId);
  } catch (error) {
    throw parseApiError(error);
  }
};

const orderService = {
  getOrders,
  getOrderById,
  updateOrderStatus,
  getVouchers,
  getVoucherById,
  createVoucher,
  updateVoucher,
  deleteVoucher,
  getPromotions,
  createPromotion,
  deletePromotion,
};

export default orderService;
