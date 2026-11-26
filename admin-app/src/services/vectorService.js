import axios from "axios";
import { CHATBOT_API_BASE_URL } from "../constants/apiConstants";
import { getToken } from "./localStorageService";

const chatbotClient = axios.create({
  baseURL: CHATBOT_API_BASE_URL,
  timeout: 180 * 1000,
  headers: {
    "Content-Type": "application/json",
  },
});

chatbotClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const parseChatbotError = (error) => {
  if (!error?.response) {
    return {
      isOffline: true,
      message: `Không thể kết nối tới dịch vụ AI (rag-chatbot) tại ${CHATBOT_API_BASE_URL}. Vui lòng kiểm tra service FastAPI đang chạy.`,
    };
  }
  const detail = error.response?.data?.detail;
  const msg = Array.isArray(detail)
    ? detail.map((d) => d.msg || JSON.stringify(d)).join("; ")
    : detail || error.response?.data?.message || "Yêu cầu xử lý Vector thất bại.";
  return {
    status: error.response.status,
    message: String(msg),
  };
};

export const getVectorOverview = async () => {
  try {
    const response = await chatbotClient.get("/api/v1/ingest/overview");
    return response.data;
  } catch (error) {
    throw parseChatbotError(error);
  }
};

export const upsertSelectedVectors = async (productIds) => {
  try {
    const response = await chatbotClient.post("/api/v1/ingest/vectors/upsert", {
      product_ids: productIds,
    });
    return response.data;
  } catch (error) {
    throw parseChatbotError(error);
  }
};

export const deleteSelectedVectors = async (productIds) => {
  try {
    const response = await chatbotClient.post("/api/v1/ingest/vectors/delete", {
      product_ids: productIds,
    });
    return response.data;
  } catch (error) {
    throw parseChatbotError(error);
  }
};

export const rebuildAllVectors = async () => {
  try {
    const response = await chatbotClient.post("/api/v1/ingest/vectors/rebuild");
    return response.data;
  } catch (error) {
    throw parseChatbotError(error);
  }
};

const vectorService = {
  getVectorOverview,
  upsertSelectedVectors,
  deleteSelectedVectors,
  rebuildAllVectors,
};

export default vectorService;
