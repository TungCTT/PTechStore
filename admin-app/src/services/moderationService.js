import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getAllReviews = async (status) => {
  try {
    const params = status ? { status } : undefined;
    const response = await axiosClient.get("/reviews", { params });
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const moderateReview = async (id, payload) => {
  try {
    const response = await axiosClient.patch(`/reviews/${id}/moderate`, payload);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteReview = async (id) => {
  try {
    await axiosClient.delete(`/reviews/${id}`);
  } catch (error) {
    throw parseApiError(error);
  }
};

export const getAllComments = async (status) => {
  try {
    const params = status ? { status } : undefined;
    const response = await axiosClient.get("/comments", { params });
    return response.data.result || [];
  } catch (error) {
    throw parseApiError(error);
  }
};

export const moderateComment = async (id, payload) => {
  try {
    const response = await axiosClient.patch(`/comments/${id}/moderate`, payload);
    return response.data.result;
  } catch (error) {
    throw parseApiError(error);
  }
};

export const deleteComment = async (id) => {
  try {
    await axiosClient.delete(`/comments/${id}`);
  } catch (error) {
    throw parseApiError(error);
  }
};

const moderationService = {
  getAllReviews,
  moderateReview,
  deleteReview,
  getAllComments,
  moderateComment,
  deleteComment,
};

export default moderationService;
