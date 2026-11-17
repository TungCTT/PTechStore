import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const createOrder = async (payload) => {
  try {
    const response = await axiosClient.post("/orders", payload);
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getMyOrders = async () => {
  try {
    const response = await axiosClient.get("/orders/my-orders");
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getOrderByCode = async (orderCode) => {
  try {
    const response = await axiosClient.get(`/orders/code/${orderCode}`);
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const cancelMyOrder = async (orderId) => {
  try {
    const response = await axiosClient.patch(`/orders/${orderId}/cancel`);
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};
