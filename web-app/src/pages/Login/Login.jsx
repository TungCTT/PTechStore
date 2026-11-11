import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthCard from "../../components/auth/AuthCard/AuthCard";
import GoogleLoginButton from "../../components/auth/GoogleLoginButton/GoogleLoginButton";
import Button from "../../components/common/Button/Button";
import { LockIcon, MailIcon } from "../../components/common/Icons/Icons";
import TextField from "../../components/common/TextField/TextField";
import useAuth from "../../hooks/useAuth";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch } from "../../redux/hooks";
import { loginWithPassword } from "../../redux/slices/authSlice";
import { validateLogin } from "../../utils/validators";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isAuthenticated, loading } = useAuth();
  const { showError } = useNotification();

  const redirectTo = location.state?.from?.pathname || "/";

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationErrors = validateLogin(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      await dispatch(loginWithPassword(form)).unwrap();
    } catch (error) {
      showError(error.message);
    }
  };

  return (
    <AuthCard
      title="Đăng nhập"
      highlight="Ptech."
      subtitle="Chào mừng bạn quay lại! Đăng nhập để lưu cấu hình PC và tiếp tục mua sắm."
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Email"
          name="email"
          type="email"
          icon={MailIcon}
          placeholder="Nhập email của bạn"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <TextField
          label="Mật khẩu"
          name="password"
          type="password"
          icon={LockIcon}
          placeholder="Nhập mật khẩu của bạn"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <Button type="submit" size="lg" fullWidth loading={loading}>
          Đăng nhập
        </Button>
      </form>

      <div className="auth-divider">hoặc tiếp tục với</div>
      <GoogleLoginButton>Đăng nhập bằng Google</GoogleLoginButton>

      <p className="auth-switch">
        Bạn chưa có tài khoản?
        <Link to="/register">Đăng ký ngay</Link>
      </p>
    </AuthCard>
  );
}
