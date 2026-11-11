import {
  KEY_CACHE_PREFIX,
  KEY_DRAFT_PREFIX,
  KEY_TOKEN,
} from "../constants/storageKeys";

export const setToken = (token) => {
  localStorage.setItem(KEY_TOKEN, token);
};

export const getToken = () => {
  return localStorage.getItem(KEY_TOKEN);
};

export const getAccessToken = getToken;

export const removeToken = () => {
  localStorage.removeItem(KEY_TOKEN);
};

// Lưu cache dữ liệu danh sách để mở trang hiển thị tức thì (Stale-While-Revalidate) và xem khi mất mạng
export const saveCacheSnapshot = (key, data) => {
  try {
    localStorage.setItem(
      `${KEY_CACHE_PREFIX}${key}`,
      JSON.stringify({ updatedAt: Date.now(), data })
    );
  } catch (e) {
    // Bỏ qua nếu bộ nhớ đầy
  }
};

export const loadCacheSnapshot = (key) => {
  try {
    const raw = localStorage.getItem(`${KEY_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
};

// Lưu nháp tự động các biểu mẫu (Auto-Draft)
export const saveFormDraft = (draftKey, value) => {
  try {
    const payload = {
      savedAt: new Date().toISOString(),
      value,
    };
    localStorage.setItem(`${KEY_DRAFT_PREFIX}${draftKey}`, JSON.stringify(payload));
    return payload.savedAt;
  } catch (e) {
    return null;
  }
};

export const loadFormDraft = (draftKey) => {
  try {
    const raw = localStorage.getItem(`${KEY_DRAFT_PREFIX}${draftKey}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
};

export const clearFormDraft = (draftKey) => {
  try {
    localStorage.removeItem(`${KEY_DRAFT_PREFIX}${draftKey}`);
  } catch (e) {
    // ignore
  }
};
