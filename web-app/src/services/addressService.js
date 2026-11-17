import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getAddressesByUser = async (userId) => {
  try {
    const response = await axiosClient.get(`/addresses/user/${userId}`);
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const createAddress = async ({
  userId,
  recipientName,
  phone,
  province,
  district,
  ward,
  detailAddress,
  isDefault = false,
}) => {
  try {
    const response = await axiosClient.post("/addresses", {
      userId,
      recipientName,
      phone,
      province,
      district,
      ward,
      detailAddress,
      default: Boolean(isDefault),
    });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const updateAddress = async (
  addressId,
  { recipientName, phone, province, district, ward, detailAddress, isDefault }
) => {
  try {
    const response = await axiosClient.put(`/addresses/${addressId}`, {
      recipientName,
      phone,
      province,
      district,
      ward,
      detailAddress,
      default: Boolean(isDefault),
    });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const deleteAddress = async (addressId) => {
  try {
    const response = await axiosClient.delete(`/addresses/${addressId}`);
    return response.data;
  } catch (err) {
    throw parseApiError(err);
  }
};
