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
    <div className="admin-login-page">
      <Toast
        open={open}
        type={type}
        message={message}
        onClose={hideNotification}
      />

      <div className="admin-login-card">
        <div className="admin-login-card__top">
          <Logo to="/login" variant="dark" />
          <h1>Đăng nhập Quản trị Ptech</h1>
        </div>

        <form onSubmit={handleSubmit} className="admin-login-form" noValidate>
          <TextField
            name="username"
            label="Tên đăng nhập"
            placeholder="Nhập tài khoản admin..."
            value={values.username}
            onChange={handleChange}
            error={errors.username}
            autoComplete="username"
            required
          />

          <TextField
            name="password"
            type="password"
            label="Mật khẩu"
            placeholder="Nhập mật khẩu..."
            value={values.password}
            onChange={handleChange}
            error={errors.password}
            autoComplete="current-password"
            required
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
          >
            Đăng nhập vào Bảng điều khiển
          </Button>
        </form>

      </div>
    </div>
  );
}

export default Login;
