import "./Logo.css";

export default function Logo({ variant = "dark", size = "md" }) {
  const pinStroke = variant === "light" ? "#ffffff" : "#1d1d1f";

  return (
    <span className={`logo logo--${variant} logo--${size}`}>
      <svg className="logo__mark" viewBox="0 0 28 28" aria-hidden="true">
        <path
          d="M10 1.5v3.5M14 1.5v3.5M18 1.5v3.5M10 23v3.5M14 23v3.5M18 23v3.5M1.5 10h3.5M1.5 14h3.5M1.5 18h3.5M23 10h3.5M23 14h3.5M23 18h3.5"
          stroke={pinStroke}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <rect x="5" y="5" width="18" height="18" rx="5" fill="var(--color-primary)" />
        <rect x="10" y="10" width="8" height="8" rx="2" fill="#ffffff" />
      </svg>
      <span className="logo__text">
        Ptech<span>.</span>
      </span>
    </span>
  );
}
