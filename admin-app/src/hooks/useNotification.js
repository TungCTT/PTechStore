import { useCallback } from "react";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import {
  showNotification,
  hideNotification as hideNotificationAction,
} from "../redux/slices/notificationSlice";

export default function useNotification() {
  const dispatch = useAppDispatch();
  const { open, type, message } = useAppSelector((state) => state.notification);

  const showError = useCallback(
    (msg) => dispatch(showNotification({ type: "error", message: msg })),
    [dispatch]
  );

  const showSuccess = useCallback(
    (msg) => dispatch(showNotification({ type: "success", message: msg })),
    [dispatch]
  );

  const showWarning = useCallback(
    (msg) => dispatch(showNotification({ type: "warning", message: msg })),
    [dispatch]
  );

  const hideNotification = useCallback(
    () => dispatch(hideNotificationAction()),
    [dispatch]
  );

  return {
    open,
    type,
    message,
    hideNotification,
    showError,
    showSuccess,
    showWarning,
  };
}
