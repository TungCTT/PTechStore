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
export default function useAutoDraft(draftKey, initialState) {
  const initialRef = useRef(initialState);
  const existingDraft = useRef(loadFormDraft(draftKey));

  const [values, setValues] = useState(() =>
    existingDraft.current?.value
      ? { ...initialState, ...existingDraft.current.value }
      : initialState
  );
  const [savedAt, setSavedAt] = useState(
    () => existingDraft.current?.savedAt || null
  );
  const [hasRestoredDraft, setHasRestoredDraft] = useState(() =>
    Boolean(existingDraft.current?.value)
  );

  useEffect(() => {
    const loaded = loadFormDraft(draftKey);
    if (loaded?.value) {
      setValues({ ...initialRef.current, ...loaded.value });
      setSavedAt(loaded.savedAt || null);
      setHasRestoredDraft(true);
    } else {
      setSavedAt(null);
      setHasRestoredDraft(false);
    }
  }, [draftKey]);

  useEffect(() => {
    const isSameAsInitial =
      JSON.stringify(values) === JSON.stringify(initialRef.current);

    if (isSameAsInitial) {
      return undefined;
    }

    const timer = setTimeout(() => {
      const ts = saveFormDraft(draftKey, values);
      if (ts) setSavedAt(ts);
    }, 350);

    return () => clearTimeout(timer);
  }, [draftKey, values]);

  const discardDraft = useCallback(
    (nextState = initialRef.current) => {
      clearFormDraft(draftKey);
      setValues(nextState);
      setSavedAt(null);
      setHasRestoredDraft(false);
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
    discardDraft,
    clearDraft: discardDraft,
  };
}
