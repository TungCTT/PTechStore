import React, { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAppDispatch } from "../../redux/hooks";
import { fetchAllAdminData } from "../../redux/slices/adminDataSlice";
import useAuth from "../../hooks/useAuth";
import useNotification from "../../hooks/useNotification";
import Logo from "../../components/common/Logo/Logo";
import TextField from "../../components/common/TextField/TextField";
import Button from "../../components/common/Button/Button";
import Toast from "../../components/common/Toast/Toast";
import { validateLoginForm } from "../../utils/validators";
import "./Login.css";

function Login() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, loading, loginUser } = useAuth();
  const { open, type, message, showError, hideNotification } =
    useNotification();

  const [values, setValues] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});

  if (isAuthenticated) {
    const redirectTo = location.state?.from?.pathname || "/";
    return <Navigate to={redirectTo} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formErrors = validateLoginForm(values);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    try {
      await loginUser(values);
      dispatch(fetchAllAdminData());
      const redirectTo = location.state?.from?.pathname || "/";
      navigate(redirectTo, { replace: true });
    } catch (err) {
      showError(err?.message || "Đăng nhập thất bại. Vui lòng kiểm tra lại.");
    }
  };

  return (
    <div className="login-shell">
      <Toast
        open={open}
        type={type}
        message={message}
        onClose={hideNotification}
      />

      <header className="login-topbar">
        <Logo to="/login" variant="light" />
        <span>Ptech Admin Management</span>
      </header>

      <div className="login-body">
        <div className="login-box">
          <div className="login-box__head">
            <h1>SIGN IN TO PTECH ADMIN</h1>
            <p>Nhập tài khoản quản trị viên để truy cập hệ thống điều hành</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            <TextField
              name="username"
              label="Username / Email"
              placeholder="admin@ptech.com"
              value={values.username}
              onChange={handleChange}
              error={errors.username}
              autoComplete="username"
              required
            />

            <TextField
              name="password"
              type="password"
              label="Password"
              placeholder="••••••••"
              value={values.password}
              onChange={handleChange}
              error={errors.password}
              autoComplete="current-password"
              required
            />

            <div className="login-actions">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={loading}
              >
                SIGN IN
              </Button>
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => {
                  setValues({ username: "", password: "" });
                  setErrors({});
                }}
              >
                CLEAR
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Login;
