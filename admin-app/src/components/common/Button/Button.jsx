import React from "react";
import "./Button.css";

function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  fullWidth = false,
  loading = false,
  disabled = false,
  onClick,
  className = "",
  title,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      title={title}
      className={`ptech-btn ptech-btn--${variant} ptech-btn--${size} ${
        fullWidth ? "ptech-btn--full" : ""
      } ${className}`.trim()}
      {...rest}
    >
      {loading && <span className="ptech-btn__spinner" aria-hidden="true" />}
      <span className="ptech-btn__content">{children}</span>
    </button>
  );
}

export default Button;
