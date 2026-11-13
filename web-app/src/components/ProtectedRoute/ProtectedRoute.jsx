import { Navigate, Outlet, useLocation } from "react-router-dom";
import Spinner from "../common/Spinner/Spinner";
import useAuth from "../../hooks/useAuth";
import "./ProtectedRoute.css";

export default function ProtectedRoute() {
  const location = useLocation();
  const { initializing, isAuthenticated } = useAuth();

  if (initializing) {
    return (
      <div className="protected-route__loading">
        <Spinner />
        <p>Đang tải...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
