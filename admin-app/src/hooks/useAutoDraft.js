import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearFormDraft,
  loadFormDraft,
  saveFormDraft,
} from "../services/localStorageService";

/**
 * Hook lưu nháp tự động (Auto-Draft):
 * - Khôi phục dữ liệu đang nhập dở khi F5 tải lại trang hoặc rớt mạng.
 * - Tự động lưu vào localStorage mỗi khi người dùng gõ.
 */
export default function useAutoDraft(draftKey, initialState, options = {}) {
  const { autoRestore = true } = options;
  const baselineRef = useRef(initialState);
  const skipSaveOnceRef = useRef(false);
  const existingDraft = useRef(loadFormDraft(draftKey));

  const [values, setValues] = useState(() =>
    autoRestore && existingDraft.current?.value
      ? { ...initialState, ...existingDraft.current.value }
      : initialState
  );
  const [savedAt, setSavedAt] = useState(() =>
    autoRestore ? existingDraft.current?.savedAt || null : null
  );
  const [hasRestoredDraft, setHasRestoredDraft] = useState(() =>
    Boolean(autoRestore && existingDraft.current?.value)
  );
  const [storedDraft, setStoredDraft] = useState(() =>
    existingDraft.current?.value ? existingDraft.current : null
  );

  useEffect(() => {
    const loaded = loadFormDraft(draftKey);
    setStoredDraft(loaded?.value ? loaded : null);
    if (autoRestore && loaded?.value) {
      setValues({ ...baselineRef.current, ...loaded.value });
      setSavedAt(loaded.savedAt || null);
      setHasRestoredDraft(true);
    } else {
      setSavedAt(null);
      setHasRestoredDraft(false);
    }
  }, [draftKey, autoRestore]);

  useEffect(() => {
    if (skipSaveOnceRef.current) {
      skipSaveOnceRef.current = false;
      return undefined;
    }
    const isSameAsBaseline =
      JSON.stringify(values) === JSON.stringify(baselineRef.current);

    if (isSameAsBaseline) {
      return undefined;
    }

    const timer = setTimeout(() => {
      const ts = saveFormDraft(draftKey, values);
      if (ts) {
        setSavedAt(ts);
        setStoredDraft({ value: values, savedAt: ts });
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [draftKey, values]);

  const syncBaseline = useCallback((nextBaseline) => {
    baselineRef.current = nextBaseline;
    skipSaveOnceRef.current = true;
    setValues(nextBaseline);
    setSavedAt(null);
    setHasRestoredDraft(false);
  }, []);

  const restoreStoredDraft = useCallback(() => {
    const loaded = loadFormDraft(draftKey);
    if (!loaded?.value) return false;
    setValues({ ...baselineRef.current, ...loaded.value });
    setSavedAt(loaded.savedAt || null);
    setHasRestoredDraft(true);
    setStoredDraft(loaded);
    return true;
  }, [draftKey]);

  const discardDraft = useCallback(
    (nextState = baselineRef.current) => {
      clearFormDraft(draftKey);
      baselineRef.current = nextState;
      skipSaveOnceRef.current = true;
      setValues(nextState);
      setSavedAt(null);
      setHasRestoredDraft(false);
      setStoredDraft(null);
    },
    [draftKey]
  );

  return {
    values,
    setValues,
    savedAt,
    draftSavedAt: savedAt,
    hasRestoredDraft,
    hasDraft: hasRestoredDraft || Boolean(savedAt),
    storedDraft,
    syncBaseline,
    restoreStoredDraft,
    discardDraft,
    clearDraft: discardDraft,
  };
}
