import axiosClient, { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

const COLLECTED_PREFIX = "ptech_collected_vouchers_";

const getStorageKey = (userId) =>
  `${COLLECTED_PREFIX}${userId ? String(userId) : "guest"}`;

export const getCollectedVoucherCodes = (userId) => {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const collectVoucherCode = (userId, code) => {
  if (!userId || !code) return [];
  const normalized = String(code).trim().toUpperCase();
  const current = getCollectedVoucherCodes(userId);
  if (current.includes(normalized)) return current;
  const next = [normalized, ...current];
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
};

export const getAvailableVouchers = async () => {
  try {
    const response = await axiosPublic.get("/vouchers/available");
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
