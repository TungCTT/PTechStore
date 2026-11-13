import { useEffect } from "react";

// Calls `handler` when a mousedown happens outside of the element held by `ref`.
// `handler` should be memoized (useCallback) to avoid re-subscribing on every render.
export default function useClickOutside(ref, handler) {
  useEffect(() => {
    const listener = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        handler();
      }
    };

    document.addEventListener("mousedown", listener);
    return () => document.removeEventListener("mousedown", listener);
  }, [ref, handler]);
}
