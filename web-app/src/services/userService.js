import axiosClient, { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

const userService = {
  register: async ({ fullName, email, phone, password }) => {
    try {
      const response = await axiosPublic.post("/users", { fullName, email, phone, password });
      return response.data.result;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  getMyInfo: async () => {
    try {
      const response = await axiosClient.get("/users/myInfo");
      return response.data.result;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  updateMyInfo: async ({ fullName, phone, avatarUrl, password }) => {
    try {
      const payload = {};
      if (fullName !== undefined) payload.fullName = fullName;
      if (phone !== undefined) payload.phone = phone;
      if (avatarUrl !== undefined) payload.avatarUrl = avatarUrl;
      if (password !== undefined) payload.password = password;

      const response = await axiosClient.put("/users/update/my-info", payload);
      return response.data.result;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  createPassword: async (password) => {
    try {
      const response = await axiosClient.post("/users/create-password", { password });
      return response.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};

export default userService;
