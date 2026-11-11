import {
  CONFLICT_ERROR_MESSAGE,
  DEFAULT_ERROR_MESSAGE,
  ERROR_MESSAGES,
  NETWORK_ERROR_MESSAGE,
} from "../constants/errorMessages";

export const parseApiError = (error) => {
  if (error?.isConflict) {
    return {
      code: "CONFLICT",
      isConflict: true,
      latestData: error.latestData,
      message: error.message || CONFLICT_ERROR_MESSAGE,
    };
  }

  // Nếu đã được parse rồi thì trả lại nguyên bản
  if (error && typeof error === "object" && "message" in error && !("response" in error)) {
    return error;
  }

  const responseData = error?.response?.data;

  if (!error?.response) {
    return { code: "NETWORK_ERROR", isOffline: true, message: NETWORK_ERROR_MESSAGE };
  }

  const code = responseData?.code ?? null;

  return {
    code,
    message: ERROR_MESSAGES[code] || responseData?.message || DEFAULT_ERROR_MESSAGE,
  };
};
