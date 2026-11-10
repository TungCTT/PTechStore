import { Link, Outlet } from "react-router-dom";
import Logo from "../../components/common/Logo/Logo";
import BrandPanel from "./BrandPanel";
import "./AuthLayout.css";

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <BrandPanel />

      <main className="auth-layout__main">
        <Link to="/" className="auth-layout__mobile-logo" aria-label="PTechStore - Trang chủ">
          <Logo size="lg" />
        </Link>
        <Outlet />
      </main>
    </div>
  );
}
