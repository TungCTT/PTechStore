import axiosClient from "./axiosClient";
import authService from "../services/authService";
import { getToken, setToken } from "../services/localStorageService";
import store from "../redux/store";
import { logout } from "../redux/slices/authSlice";

const UNAUTHENTICATED_CODE = 1006;

let refreshPromise = null;

const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = authService
      .refreshToken(getToken())
      .then(({ token }) => {
        setToken(token);
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

export default function setupAxiosInterceptors() {
  axiosClient.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      if (
        error.response?.status !== 401 ||
        !originalRequest ||
        originalRequest._retry ||
        !getToken()
      ) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      const sentWithCurrentToken =
        originalRequest.headers.Authorization === `Bearer ${getToken()}`;

      let token;
      try {
        token = sentWithCurrentToken ? await refreshAccessToken() : getToken();
      } catch (refreshError) {
        if (refreshError?.code === UNAUTHENTICATED_CODE) {
          store.dispatch(logout());
        }
        return Promise.reject(error);
      }

      originalRequest.headers.Authorization = `Bearer ${token}`;
      return axiosClient(originalRequest);
    }
  );
}
