import { useEffect } from "react";
import { SYNC_CHANNEL_NAME } from "../constants/storageKeys";

export const broadcastAdminMutation = (payload = {}) => {
  const message = {
    ...payload,
    timestamp: Date.now(),
  };

  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.postMessage(message);
      channel.close();
    }
    localStorage.setItem(SYNC_CHANNEL_NAME, JSON.stringify(message));
  } catch (e) {
    // ignore
  }
};

/**
 * Lắng nghe thay đổi từ các Tab / Cửa sổ khác của Admin đang mở đồng thời
 * để tự động đồng bộ lại danh sách và tránh hiển thị dữ liệu cũ.
 */
export default function useMultiTabSync(onSyncSignal) {
  useEffect(() => {
    let channel = null;

    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event?.data && typeof onSyncSignal === "function") {
          onSyncSignal(event.data);
        }
      };
    }

    const handleStorage = (event) => {
      if (event.key === SYNC_CHANNEL_NAME && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (typeof onSyncSignal === "function") onSyncSignal(parsed);
        } catch (e) {
          // ignore
        }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      if (channel) channel.close();
      window.removeEventListener("storage", handleStorage);
    };
  }, [onSyncSignal]);
}
