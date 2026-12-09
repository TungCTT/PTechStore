import { axiosPublic } from "../config/axiosClient";
import { parseApiError } from "./apiError";

const INVALID_CREDENTIALS_MESSAGE = "Email hoặc mật khẩu không chính xác";
const USER_NOT_EXISTED_CODE = 1005;
const UNAUTHENTICATED_CODE = 1006;

const authService = {
  login: async (email, password) => {
    try {
      const response = await axiosPublic.post("/auth/token", { email, password });
      return response.data.result;
    } catch (error) {
      const parsed = parseApiError(error);

      // Do not reveal whether the email exists or the password was wrong.
      if (parsed.code === USER_NOT_EXISTED_CODE || parsed.code === UNAUTHENTICATED_CODE) {
        const credentialsError = { ...parsed, message: INVALID_CREDENTIALS_MESSAGE };
        throw credentialsError;
      }

      throw parsed;
    }
  },

  loginWithGoogle: async (authCode) => {
    try {
      const response = await axiosPublic.post(
        `/auth/outbound/authentication?code=${encodeURIComponent(authCode)}`
      );
      return response.data.result;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  refreshToken: async (token) => {
    try {
      const response = await axiosPublic.post("/auth/refresh", { token });
      return response.data.result;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  logout: async (token) => {
    try {
      await axiosPublic.post("/auth/logout", { token });
    } catch (error) {
      throw parseApiError(error);
    }
  },

  forgotPassword: async (email) => {
    try {
      const response = await axiosPublic.post("/auth/forgot-password", { email });
      return response.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },

  resetPassword: async ({ email, otp, newPassword }) => {
    try {
      const response = await axiosPublic.post("/auth/reset-password", {
        email,
        otp,
        newPassword,
      });
      return response.data;
    } catch (error) {
      throw parseApiError(error);
    }
  },
};

export default authService;
