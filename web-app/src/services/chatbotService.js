import axios from "axios";
import { getToken } from "./localStorageService";

export const CHATBOT_BASE_URL =
  process.env.REACT_APP_CHATBOT_URL || "http://localhost:8000";

const chatbotClient = axios.create({
  baseURL: CHATBOT_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

chatbotClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const sendChatMessage = async ({ message, sessionId }) => {
  const response = await chatbotClient.post("/api/v1/chat", {
    message,
    session_id: sessionId,
  });
  return response.data;
};

export const getChatHistory = async (sessionId) => {
  const response = await chatbotClient.get(
    `/api/v1/chat/history/${encodeURIComponent(sessionId)}`
  );
  return response.data;
};

export const clearChatHistory = async (sessionId) => {
  const response = await chatbotClient.delete(
    `/api/v1/chat/history/${encodeURIComponent(sessionId)}`
  );
  return response.data;
};
