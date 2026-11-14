import { useEffect } from "react";
import { SYNC_CHANNEL_NAME } from "../constants/storageKeys";
import { TAB_ID, broadcastResourceChange } from "../services/concurrencyService";

/**
 * Phát thông báo kèm mô tả ngắn cho các tab khác (vd. "Sản phẩm X vừa được cập nhật").
 */
export const broadcastAdminMutation = (payload = {}) => {
  broadcastResourceChange(
    payload.resource || "admin",
    payload.action || "mutation",
    payload.id || null,
    payload.summary || ""
  );
};

/**
 * Lắng nghe thay đổi từ các Tab / Cửa sổ khác của Admin đang mở đồng thời
 * để tự động đồng bộ lại danh sách và tránh hiển thị dữ liệu cũ.
 * Bỏ qua các tín hiệu do chính tab hiện tại phát ra.
 */
export default function useMultiTabSync(onSyncSignal) {
  useEffect(() => {
    let channel = null;

    const deliver = (data) => {
      if (!data || data.sourceTabId === TAB_ID) return;
      if (typeof onSyncSignal === "function") onSyncSignal(data);
    };

    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = (event) => deliver(event?.data);
    }

    const handleStorage = (event) => {
      if (event.key === SYNC_CHANNEL_NAME && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          // Nếu trình duyệt hỗ trợ BroadcastChannel thì tín hiệu đã được nhận ở trên
          if (!channel) deliver(parsed);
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
