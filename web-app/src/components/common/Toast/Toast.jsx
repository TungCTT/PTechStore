import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../../../redux/hooks";
import { hideNotification } from "../../../redux/slices/notificationSlice";
import "./Toast.css";

const AUTO_HIDE_MS = 6000;

export default function Toast() {
  const dispatch = useAppDispatch();
  const { open, type, message } = useAppSelector((state) => state.notification);

  useEffect(() => {
    if (!open) return undefined;

    const timer = setTimeout(() => dispatch(hideNotification()), AUTO_HIDE_MS);
    return () => clearTimeout(timer);
  }, [open, message, dispatch]);

  if (!open) return null;

  return (
    <div className={`toast toast--${type}`} role="alert">
      <span className="toast__message">{message}</span>
      <button
        type="button"
        className="toast__close"
        aria-label="close"
        onClick={() => dispatch(hideNotification())}
      >
        ×
      </button>
    </div>
  );
}
