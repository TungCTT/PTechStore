import { Link } from "react-router-dom";
import "./Dropdown.css";

export default function DropdownItem({ icon: Icon, danger = false, to, children, ...rest }) {
  const className = `dropdown__item${danger ? " dropdown__item--danger" : ""}`;
  const content = (
    <>
      {Icon && <Icon size={18} />}
      {children}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={className} role="menuitem" {...rest}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" className={className} role="menuitem" {...rest}>
      {content}
    </button>
  );
}
