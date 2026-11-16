import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const createVnpayPayment = async ({ userId, orderId }) => {
  try {
    const response = await axiosClient.post("/payments/create", {
      userId,
      orderId,
    });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};
