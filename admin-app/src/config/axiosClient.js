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

export const axiosPublic = axios.create(baseConfig);

const axiosClient = axios.create(baseConfig);

axiosClient.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default axiosClient;
