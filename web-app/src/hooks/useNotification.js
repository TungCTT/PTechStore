import { useCallback } from "react";
import { useAppDispatch } from "../redux/hooks";
import { showNotification } from "../redux/slices/notificationSlice";

export default function useNotification() {
  const dispatch = useAppDispatch();

  const showError = useCallback(
    (message) => dispatch(showNotification({ type: "error", message })),
    [dispatch]
  );

  const showSuccess = useCallback(
    (message) => dispatch(showNotification({ type: "success", message })),
    [dispatch]
  );

  return { showError, showSuccess };
}
