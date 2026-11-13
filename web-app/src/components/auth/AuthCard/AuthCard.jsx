import "./AuthCard.css";

export default function AuthCard({ title, highlight, subtitle, wide = false, children }) {
  return (
    <div className={`auth-card${wide ? " auth-card--wide" : ""}`}>
      <h1 className="auth-card__title">
        {title} {highlight && <span>{highlight}</span>}
      </h1>
      {subtitle && <p className="auth-card__subtitle">{subtitle}</p>}
      {children}
    </div>
  );
}
