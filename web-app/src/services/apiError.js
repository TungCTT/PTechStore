import {
  DEFAULT_ERROR_MESSAGE,
  ERROR_MESSAGES,
  NETWORK_ERROR_MESSAGE,
} from "../constants/errorMessages";

// Normalizes axios/backend errors into a simple { code, message } shape
// so every service and component can handle failures the same way.
export const parseApiError = (error) => {
  const responseData = error?.response?.data;

  if (!error?.response) {
    return { code: null, message: NETWORK_ERROR_MESSAGE };
  }

  const code = responseData?.code ?? null;

  return {
    code,
    message: ERROR_MESSAGES[code] || responseData?.message || DEFAULT_ERROR_MESSAGE,
  };
};
