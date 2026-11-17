import axiosClient from "../config/axiosClient";
import { parseApiError } from "./apiError";

export const uploadSingleFile = async (file, name) => {
  try {
    const formData = new FormData();
    formData.append("file", file);
    if (name) {
      formData.append("name", name);
    }

    const response = await axiosClient.post("/files", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data?.result;
  } catch (err) {
    throw parseApiError(err);
  }
};
