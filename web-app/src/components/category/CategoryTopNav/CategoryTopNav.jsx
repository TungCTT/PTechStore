import { Link } from "react-router-dom";
import "./CategoryTopNav.css";

export default function CategoryTopNav({ categoryName = "Laptop" }) {
  return (
    <div className="cat-top-wrapper">
      <div className="cat-breadcrumb-bar">
        <div className="container cat-breadcrumb">
          <Link to="/" className="cat-breadcrumb__home">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3l9 8h-3v9h-5v-6H11v6H6v-9H3l9-8z" />
            </svg>
            <span>Trang chủ</span>
          </Link>
          <span className="cat-breadcrumb__sep">/</span>
          <span className="cat-breadcrumb__current">{categoryName}</span>
        </div>
      </div>
    </div>
  );
}
