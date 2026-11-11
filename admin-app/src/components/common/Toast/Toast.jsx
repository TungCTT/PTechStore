import React, { useEffect } from "react";
import "./Toast.css";

function Toast({
  open,
  type = "error",
  message,
  onClose,
  duration = 4500,
}) {
  useEffect(() => {
    if (!open || !message) return undefined;
    const timer = setTimeout(() => {
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [open, message, duration, onClose]);

  if (!open || !message) return null;

  return (
    <div className="ptech-toast-wrap" role="status" aria-live="polite">
      <div className={`ptech-toast ptech-toast--${type}`}>
        <span className="ptech-toast__dot" />
        <p className="ptech-toast__msg">{message}</p>
        <button
          type="button"
          className="ptech-toast__close"
          onClick={onClose}
          aria-label="Đóng thông báo"
        >
          ×
        </button>
      </div>
    </div>
  );
}

export default Toast;
