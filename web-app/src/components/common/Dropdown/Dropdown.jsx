import { useCallback, useRef, useState } from "react";
import useClickOutside from "../../../hooks/useClickOutside";
import "./Dropdown.css";

// `trigger` is a function receiving { open, toggle } and returning the element that opens the menu.
// Any click inside the panel closes it, so menu items do not need to close it themselves.
export default function Dropdown({ trigger, align = "left", panelClassName = "", children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close);

  return (
    <div className="dropdown" ref={ref}>
      {trigger({ open, toggle: () => setOpen((value) => !value) })}
      {open && (
        <div
          className={`dropdown__panel dropdown__panel--${align} ${panelClassName}`.trim()}
          role="menu"
          onClick={close}
        >
          {children}
        </div>
      )}
    </div>
  );
}
