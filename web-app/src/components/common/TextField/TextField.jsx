import { useId, useState } from "react";
import { EyeIcon, EyeOffIcon } from "../Icons/Icons";
import "./TextField.css";

export default function TextField({
  label,
  type = "text",
  icon: Icon,
  error,
  hint,
  optional = false,
  ...rest
}) {
  const id = useId();
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="field">
      {label && (
        <label htmlFor={id} className="field__label">
          {label}
          {optional && <span className="field__optional">(không bắt buộc)</span>}
        </label>
      )}

      <div className={`field__control${error ? " field__control--error" : ""}`}>
        {Icon && (
          <span className="field__icon">
            <Icon size={18} />
          </span>
        )}
        <input
          id={id}
          className="field__input"
          type={isPassword && showPassword ? "text" : type}
          aria-invalid={Boolean(error)}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            className="field__toggle"
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
          </button>
        )}
      </div>

      {error ? (
        <p className="field__error" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="field__hint">{hint}</p>
      )}
    </div>
  );
}
