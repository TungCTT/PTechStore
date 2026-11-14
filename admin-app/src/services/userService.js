import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";
import { broadcastResourceChange, verifyNoConflict } from "./concurrencyService";

const userService = {
  getMyInfo: async () => {
    try {
      const response = await axiosClient.get("/users/myInfo");
      return response.data.result;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  getUsers: async () => {
    try {
      const response = await axiosClient.get("/users");
      return response.data.result || [];
    } catch (error) {
      throw parseApiError(error);
    }
  },

  getUserById: async (userId) => {
    try {
      const response = await axiosClient.get(`/users/${userId}`);
      return response.data.result;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  updateUser: async (userId, payload, options = {}) => {
    try {
      await verifyNoConflict({
        fetchLatestFn: () => userService.getUserById(userId),
        baselineHash: options.baselineHash,
        forceOverwrite: options.forceOverwrite,
      });
      const response = await axiosClient.put(`/users/${userId}`, payload);
      broadcastResourceChange("users", "update", userId);
      return response.data.result;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  deleteUser: async (userId) => {
    try {
      await axiosClient.delete(`/users/${userId}`);
      broadcastResourceChange("users", "delete", userId);
    } catch (error) {
      throw parseApiError(error);
    }
  },

  getRoles: async () => {
    try {
      const response = await axiosClient.get("/roles");
      return response.data.result || [];
    } catch (error) {
      throw parseApiError(error);
    }
  },

  getTiers: async () => {
    try {
      const response = await axiosClient.get("/tiers");
      return response.data.result || [];
    } catch (error) {
      throw parseApiError(error);
    }
  },
};

export default userService;
