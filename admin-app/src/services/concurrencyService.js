import { CONFLICT_ERROR_MESSAGE } from "../constants/errorMessages";
import { SYNC_CHANNEL_NAME } from "../constants/storageKeys";

// Mã định danh của tab trình duyệt hiện tại, dùng để bỏ qua tín hiệu đồng bộ do chính tab này phát ra
export const TAB_ID = `${Date.now().toString(36)}-${Math.random()
  .toString(36)
  .slice(2, 8)}`;

// Tạo chữ ký (fingerprint) chuẩn hóa của bản ghi khi Admin bắt đầu bấm "Sửa"
export const computeSnapshotHash = (entity, fields) => {
  if (!entity) return "";
  try {
    const source =
      Array.isArray(fields) && fields.length > 0
        ? fields.reduce((acc, f) => {
            acc[f] = entity[f];
            return acc;
          }, {})
        : entity;

    const normalize = (val) => {
      if (Array.isArray(val)) return val.map(normalize);
      if (val && typeof val === "object") {
        return Object.keys(val)
          .sort()
          .reduce((acc, key) => {
            acc[key] = normalize(val[key]);
            return acc;
          }, {});
      }
      return val;
    };
    return JSON.stringify(normalize(source));
  } catch (e) {
    return "";
  }
};

/**
 * Kiểm tra xung đột dữ liệu trước khi PUT/PATCH (Optimistic Concurrency Check):
 * Nếu một người dùng khác đã thay đổi bản ghi trên server kể từ lúc mở form,
 * hàm sẽ ném lỗi isConflict kèm dữ liệu mới nhất trên server để người dùng quyết định.
 */
export const verifyNoConflict = async ({
  fetchLatestFn,
  baselineHash,
  baseHash,
  compareFields,
  forceOverwrite = false,
}) => {
  const effectiveHash = baselineHash || baseHash;
  if (!effectiveHash || forceOverwrite || typeof fetchLatestFn !== "function") {
    return null;
  }

  const latestData = await fetchLatestFn();
  const currentServerHash = computeSnapshotHash(latestData, compareFields);

  if (currentServerHash && currentServerHash !== effectiveHash) {
    const conflictError = {
      code: "CONFLICT",
      isConflict: true,
      latestData,
      latestServerData: latestData,
      message: CONFLICT_ERROR_MESSAGE,
    };
    throw conflictError;
  }

  return latestData;
};

// Phát tín hiệu đồng bộ sang các Tab / Cửa sổ khác đang mở cùng trình duyệt
export const broadcastResourceChange = (resource, action, id = null, summary = "") => {
  const payload = {
    resource,
    action,
    id,
    summary,
    sourceTabId: TAB_ID,
    timestamp: Date.now(),
  };

  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.postMessage(payload);
      channel.close();
    }
    localStorage.setItem(SYNC_CHANNEL_NAME, JSON.stringify(payload));
  } catch (e) {
    // ignore
  }
};
