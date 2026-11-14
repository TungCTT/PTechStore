import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";
import { broadcastResourceChange, verifyNoConflict } from "./concurrencyService";

// ---------------- SUPPLIERS ----------------
export const getSuppliers = async () => {
  try {
    const response = await axiosClient.get("/suppliers");
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getSupplierById = async (supplierId) => {
  try {
    const response = await axiosClient.get(`/suppliers/${supplierId}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createSupplier = async (payload) => {
  try {
    const response = await axiosClient.post("/suppliers", payload);
    broadcastResourceChange("suppliers", "create");
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const updateSupplier = async (supplierId, payload, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getSupplierById(supplierId),
      baselineHash: options.baselineHash || options.baseHash,
      compareFields: ["name", "contactInfo", "address"],
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.put(`/suppliers/${supplierId}`, payload);
    broadcastResourceChange("suppliers", "update", supplierId);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteSupplier = async (supplierId) => {
  try {
    await axiosClient.delete(`/suppliers/${supplierId}`);
    broadcastResourceChange("suppliers", "delete", supplierId);
  } catch (error) {
    throw parseApiError(error);
  }
};

// ---------------- STOCK ENTRIES (NHẬP HÀNG) ----------------
export const getStockEntries = async () => {
  try {
    const response = await axiosClient.get("/stock-entries");
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getStockEntryById = async (stockEntryId) => {
  try {
    const response = await axiosClient.get(`/stock-entries/${stockEntryId}`);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const createStockEntry = async (payload) => {
  try {
    const response = await axiosClient.post("/stock-entries", payload);
    broadcastResourceChange("stockEntries", "create");
    broadcastResourceChange("products", "stock-update");
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const updateStockEntry = async (stockEntryId, payload, options = {}) => {
  try {
    await verifyNoConflict({
      fetchLatestFn: () => getStockEntryById(stockEntryId),
      baselineHash: options.baselineHash || options.baseHash,
      compareFields: ["supplierId", "totalCost", "items"],
      forceOverwrite: options.forceOverwrite,
    });
    const response = await axiosClient.put(
      `/stock-entries/${stockEntryId}`,
      payload
    );
    broadcastResourceChange("stockEntries", "update", stockEntryId);
    broadcastResourceChange("products", "stock-update");
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteStockEntry = async (stockEntryId) => {
  try {
    await axiosClient.delete(`/stock-entries/${stockEntryId}`);
    broadcastResourceChange("stockEntries", "delete", stockEntryId);
    broadcastResourceChange("products", "stock-update");
  } catch (error) {
    throw parseApiError(error);
  }
};

const inventoryService = {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getStockEntries,
  getStockEntryById,
  createStockEntry,
  updateStockEntry,
  deleteStockEntry,
};

export default inventoryService;
