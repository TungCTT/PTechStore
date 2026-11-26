import { Link } from "react-router-dom";
import "./ProductBreadcrumb.css";

export default function ProductBreadcrumb({ breadcrumbs = [] }) {
  return (
    <div className="pdp-breadcrumb-bar">
      <div className="container pdp-breadcrumb">
        <Link to="/" className="pdp-breadcrumb__home">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3l9 8h-3v9h-5v-6H11v6H6v-9H3l9-8z" />
          </svg>
          <span>Trang chủ</span>
        </Link>
        {breadcrumbs.slice(1).map((crumb, idx, arr) => {
          const isLast = idx === arr.length - 1;
          const label = typeof crumb === "string" ? crumb : crumb?.label;
          const to = typeof crumb === "string" ? null : crumb?.to;

          if (!label) return null;

          return (
            <span key={idx} className="pdp-breadcrumb__item">
              <span className="pdp-breadcrumb__sep">/</span>
              {!isLast && to ? (
                <Link to={to} className="pdp-breadcrumb__link">
                  {label}
                </Link>
              ) : (
                <span
                  className={
                    isLast ? "pdp-breadcrumb__current" : "pdp-breadcrumb__link"
                  }
                >
                  {label}
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
