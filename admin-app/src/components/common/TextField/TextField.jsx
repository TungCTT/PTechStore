import React from "react";
import "./TextField.css";

function TextField({
  id,
  name,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  error,
  hint,
  required = false,
  disabled = false,
  autoComplete,
  rightAction,
  multiline = false,
  rows = 3,
  min,
  max,
  step,
}) {
  const FieldTag = multiline ? "textarea" : "input";

  return (
    <div className={`ptech-field ${error ? "ptech-field--error" : ""}`}>
      {(label || rightAction) && (
        <div className="ptech-field__header">
          {label && (
            <label htmlFor={id || name} className="ptech-field__label">
              {label}
              {required && <span className="ptech-field__req">*</span>}
            </label>
          )}
          {rightAction && <div className="ptech-field__action">{rightAction}</div>}
        </div>
      )}

      <FieldTag
        id={id || name}
        name={name}
        type={multiline ? undefined : type}
        rows={multiline ? rows : undefined}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        min={min}
        max={max}
        step={step}
        className="ptech-field__input"
      />

      {error ? (
        <p className="ptech-field__error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="ptech-field__hint">{hint}</p>
      ) : null}
    </div>
  );
}

export default TextField;
