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

      if (parsed.code === USER_NOT_EXISTED_CODE || parsed.code === UNAUTHENTICATED_CODE) {
        parsed.message = INVALID_CREDENTIALS_MESSAGE;
      }

      throw parsed;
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
};

export default authService;
