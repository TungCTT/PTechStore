import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthCard from "../../components/auth/AuthCard/AuthCard";
import GoogleLoginButton from "../../components/auth/GoogleLoginButton/GoogleLoginButton";
import PasswordStrengthMeter from "../../components/auth/PasswordStrengthMeter/PasswordStrengthMeter";
import Button from "../../components/common/Button/Button";
import { LockIcon, MailIcon, PhoneIcon, UserIcon } from "../../components/common/Icons/Icons";
import TextField from "../../components/common/TextField/TextField";
import { POST_LOGIN_REDIRECT_KEY } from "../../components/productDetail/ProductPreOrderForm/ProductPreOrderForm";
import useAuth from "../../hooks/useAuth";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch } from "../../redux/hooks";
import { registerUser } from "../../redux/slices/authSlice";
import { fetchCart } from "../../redux/slices/cartSlice";
import { validateRegister } from "../../utils/validators";
import "./Register.css";

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isAuthenticated, loading } = useAuth();
  const { showError, showSuccess } = useNotification();

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreed: false,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isAuthenticated) {
      let targetUrl = location.state?.from?.pathname
        ? `${location.state.from.pathname}${location.state.from.search || ""}`
        : null;
      if (!targetUrl) {
        try {
          targetUrl = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
          if (targetUrl) sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
        } catch {
          // Ignore
        }
      } else {
        try {
          sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
        } catch {
          // Ignore
        }
      }
      dispatch(fetchCart());
      navigate(targetUrl || "/", { replace: true });
    }
  }, [isAuthenticated, navigate, location.state, dispatch]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationErrors = validateRegister(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      const { autoLogin } = await dispatch(registerUser(form)).unwrap();

      if (autoLogin) {
        showSuccess("Đăng ký thành công! Chào mừng bạn đến với PTechStore.");
      } else {
        showSuccess("Đăng ký thành công! Vui lòng đăng nhập để tiếp tục.");
        navigate("/login", { state: location.state });
      }
    } catch (error) {
      showError(error.message);
    }
  };

  return (
    <AuthCard
      wide
      title="Tạo tài khoản"
      highlight="PTechStore"
      subtitle="Chỉ mất vài giây để trở thành thành viên và nhận ưu đãi dành riêng cho bạn."
    >
      <GoogleLoginButton>Đăng ký nhanh bằng Google</GoogleLoginButton>
      <div className="auth-divider">hoặc điền thông tin bên dưới</div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="register__row">
          <TextField
            label="Họ và tên"
            name="fullName"
            icon={UserIcon}
            placeholder="Nguyễn Văn A"
            autoComplete="name"
            value={form.fullName}
            onChange={handleChange}
            error={errors.fullName}
          />
          <TextField
            label="Số điện thoại"
            name="phone"
            type="tel"
            icon={PhoneIcon}
            optional
            placeholder="0912345678"
            autoComplete="tel"
            value={form.phone}
            onChange={handleChange}
            error={errors.phone}
          />
        </div>

        <TextField
          label="Email"
          name="email"
          type="email"
          icon={MailIcon}
          placeholder="ban@example.com"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />

        <div className="register__row">
          <div>
            <TextField
              label="Mật khẩu"
              name="password"
              type="password"
              icon={LockIcon}
              placeholder="Tối thiểu 8 ký tự"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
            />
            <PasswordStrengthMeter password={form.password} />
          </div>
          <TextField
            label="Nhập lại mật khẩu"
            name="confirmPassword"
            type="password"
            icon={LockIcon}
            placeholder="Nhập lại mật khẩu"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange}
            error={errors.confirmPassword}
          />
        </div>

        <div className="register__terms">
          <label className="register__terms-label">
            <input
              type="checkbox"
              name="agreed"
              checked={form.agreed}
              onChange={handleChange}
            />
            <span>
              Tôi đã đọc và đồng ý với <strong>Điều khoản sử dụng</strong> và{" "}
              <strong>Chính sách bảo mật</strong> của PTechStore.
            </span>
          </label>
          {errors.agreed && (
            <p className="register__terms-error" role="alert">
              {errors.agreed}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" fullWidth loading={loading}>
          Hoàn tất đăng ký
        </Button>
      </form>

      <p className="auth-switch">
        Bạn đã có tài khoản?
        <Link to="/login" state={location.state}>
          Đăng nhập
        </Link>
      </p>
    </AuthCard>
  );
}
