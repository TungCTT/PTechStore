import { useId } from "react";
import "./Logo.css";

export default function Logo({ variant = "dark", size = "md" }) {
  const gradientId = `logo-gradient-${useId().replace(/:/g, "")}`;
  const isRedBrand = variant === "red-header" || variant === "red-dark";

  return (
    <span className={`logo logo--${variant} logo--${size}`}>
      {isRedBrand ? (
        <img
          className="logo__mark logo__mark--image"
          src={`${process.env.PUBLIC_URL || ""}/ptech-icon.svg`}
          alt=""
          aria-hidden="true"
        />
      ) : (
        <svg className="logo__mark" viewBox="0 0 40 40" aria-hidden="true">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#3b5bfd" />
              <stop offset="1" stopColor="#7c3aed" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="11" fill={`url(#${gradientId})`} />
          <path
            d="M14 29V11h7.2a5.6 5.6 0 0 1 0 11.2H14"
            fill="none"
            stroke="#fff"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="28.5" cy="28.5" r="2.4" fill="#22d3ee" />
        </svg>
      )}
      <span className="logo__text">
        {isRedBrand ? "Tech" : "PTech"}
        <span>Store</span>
      </span>
    </span>
  );
}
