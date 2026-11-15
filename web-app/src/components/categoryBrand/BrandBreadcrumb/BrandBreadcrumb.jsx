import { Link } from "react-router-dom";
import "./BrandBreadcrumb.css";

export default function BrandBreadcrumb({
  categorySlug = "laptop",
  categoryName = "Laptop",
  brandName = "ASUS",
}) {
  return (
    <div className="cb-breadcrumb-bar">
      <div className="container cb-breadcrumb">
        <Link to="/" className="cb-breadcrumb__home">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3l9 8h-3v9h-5v-6H11v6H6v-9H3l9-8z" />
          </svg>
          <span>Trang chủ</span>
        </Link>
        <span className="cb-breadcrumb__sep">/</span>
        <Link to={`/category/${categorySlug}`} className="cb-breadcrumb__link">
          {categoryName}
        </Link>
        <span className="cb-breadcrumb__sep">/</span>
        <span className="cb-breadcrumb__current">{brandName}</span>
      </div>
    </div>
  );
}

