import axiosClient, { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const getProductReviews = async (productId) => {
  try {
    const response = await axiosPublic.get(`/reviews/product/${productId}`);
    return (
      response.data?.result || {
        averageRating: 0,
        totalReviews: 0,
        ratingCounts: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        reviews: [],
      }
    );
  } catch (err) {
    throw parseApiError(err);
  }
};

export const checkReviewEligibility = async (productId) => {
  try {
    const response = await axiosClient.get(`/reviews/eligibility/${productId}`);
    return (
      response.data?.result || {
        eligible: false,
        orderItemId: null,
        reason: null,
      }
    );
  } catch (err) {
    throw parseApiError(err);
  }
};

export const createProductReview = async ({
  productId,
  orderItemId,
  rating,
  content,
  imageUrl,
}) => {
  try {
    const response = await axiosClient.post("/reviews", {
      productId,
      orderItemId: orderItemId || null,
      rating,
      content,
      imageUrl: imageUrl || null,
    });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getMyReviews = async () => {
  try {
    const response = await axiosClient.get("/reviews/my-reviews");
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const deleteMyReview = async (id) => {
  try {
    await axiosClient.delete(`/reviews/${id}`);
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getProductComments = async (targetId) => {
  try {
    const response = await axiosPublic.get(`/comments/product/${targetId}`);
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const createProductComment = async ({
  targetId,
  productId,
  parentCommentId,
  content,
}) => {
  try {
    const resolvedTargetId = targetId || productId;
    const response = await axiosClient.post("/comments", {
      targetId: resolvedTargetId,
      productId: resolvedTargetId,
      parentCommentId: parentCommentId || null,
      content,
    });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};

export const getMyComments = async () => {
  try {
    const response = await axiosClient.get("/comments/my-comments");
    return response.data?.result || [];
  } catch (err) {
    throw parseApiError(err);
  }
};

export const deleteMyComment = async (id) => {
  try {
    await axiosClient.delete(`/comments/${id}`);
  } catch (err) {
    throw parseApiError(err);
  }
};
