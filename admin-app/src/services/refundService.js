import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";
import { broadcastResourceChange, verifyNoConflict } from "./concurrencyService";

export const getRefundRequests = async (status) => {
  try {
    const params = status ? { status } : undefined;
    const response = await axiosClient.get("/refund-requests", { params });
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getRefundRequestById = async (id) => {
  try {
    const response = await axiosClient.get(`/refund-requests/${id}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const updateRefundStatus = async (id, payload, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getRefundRequestById(id),
      baselineHash: options.baselineHash || options.baseHash,
      compareFields: ["status", "adminNote"],
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.patch(`/refund-requests/${id}/status`, payload);
    broadcastResourceChange("refundRequests", "status-update", id);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

const refundService = {
  getRefundRequests,
  getRefundRequestById,
  updateRefundStatus,
};

export default refundService;
