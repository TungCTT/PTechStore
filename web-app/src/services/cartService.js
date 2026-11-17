import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getMyCart = async () => {
  try {
    const response = await axiosClient.get("/carts/my-cart");
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const addCartItem = async ({ variantId, quantity = 1 }) => {
  try {
    const response = await axiosClient.post("/carts/items", {
      variantId,
      quantity,
    });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const updateCartItemQuantity = async (cartItemId, quantity) => {
  try {
    const response = await axiosClient.put(`/carts/items/${cartItemId}`, {
      quantity,
    });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const removeCartItem = async (cartItemId) => {
  try {
    const response = await axiosClient.delete(`/carts/items/${cartItemId}`);
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const clearMyCart = async () => {
  try {
    const response = await axiosClient.delete("/carts/my-cart/items");
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

