import axios from "axios";
import { API_BASE_URL } from "../constants/apiConstants";
import { getToken } from "../services/localStorageService";

const REQUEST_TIMEOUT = 30 * 1000;

const baseConfig = {
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    "Content-Type": "application/json",
  },
};

// No token and no refresh logic: used for login / refresh / logout,
// so a wrong password (which the backend answers with 401) is never mistaken for an expired token.
export const axiosPublic = axios.create(baseConfig);

// Used for every request that needs the logged-in user. The 401 -> refresh behavior is
// attached in setupInterceptors.js.
const axiosClient = axios.create(baseConfig);

axiosClient.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default axiosClient;
