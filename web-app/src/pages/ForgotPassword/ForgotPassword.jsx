import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthCard from "../../components/auth/AuthCard/AuthCard";
import Button from "../../components/common/Button/Button";
import { LockIcon, MailIcon } from "../../components/common/Icons/Icons";
import TextField from "../../components/common/TextField/TextField";
import useNotification from "../../hooks/useNotification";
import authService from "../../services/authService";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useNotification();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleSendOtp = async (event) => {
    event?.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setErrors({ email: "Vui lòng nhập địa chỉ email hợp lệ" });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await authService.forgotPassword(trimmedEmail);
      setEmail(trimmedEmail);
      setStep(2);
      setResendCooldown(60);
      showSuccess("Mã OTP 6 số đã được gửi tới email của bạn");
    } catch (error) {
      const msg =
        error?.code === 1005
          ? "Email này chưa được đăng ký trong hệ thống"
          : error?.message || "Không thể gửi mã OTP, vui lòng thử lại";
      setErrors({ email: msg });
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (!/^\d{6}$/.test(otp.trim())) {
      nextErrors.otp = "Mã OTP phải gồm đúng 6 chữ số";
    }
    if (!newPassword || newPassword.length < 8) {
      nextErrors.newPassword = "Mật khẩu mới phải có ít nhất 8 ký tự";
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = "Mật khẩu xác nhận không khớp";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await authService.resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      showSuccess("Đặt lại mật khẩu thành công! Vui lòng đăng nhập lại.");
      navigate("/login", { replace: true });
    } catch (error) {
      const msg = error?.message || "Không thể đặt lại mật khẩu";
      if (error?.code === 1087 || error?.code === 1088) {
        setErrors({ otp: msg });
      }
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Quên mật khẩu"
      highlight="PTechStore"
      subtitle={
        step === 1
          ? "Nhập email đã đăng ký để nhận mã OTP 6 chữ số khôi phục mật khẩu."
          : "Nhập mã OTP 6 chữ số từ email và thiết lập mật khẩu mới."
      }
    >
      {step === 1 ? (
        <form className="auth-form" onSubmit={handleSendOtp} noValidate>
          <TextField
            label="Email"
            name="email"
            type="email"
            icon={MailIcon}
            placeholder="Nhập email tài khoản của bạn"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            error={errors.email}
          />
          <Button type="submit" size="lg" fullWidth loading={submitting}>
            Gửi mã OTP
          </Button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleResetPassword} noValidate>
          <div className="auth-otp-banner">
            Mã OTP gồm 6 chữ số đã được gửi tới <strong>{email}</strong> (có hiệu lực trong 5 phút).
          </div>

          <TextField
            label="Mã OTP (6 chữ số)"
            name="otp"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="Nhập 6 chữ số OTP"
            value={otp}
            onChange={(e) => {
              const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
              setOtp(digitsOnly);
              setErrors((prev) => ({ ...prev, otp: undefined }));
            }}
            error={errors.otp}
          />

          <div className="auth-otp-actions">
            <button
              type="button"
              className="auth-text-btn"
              onClick={() => {
                setStep(1);
                setOtp("");
                setErrors({});
              }}
            >
              Đổi email khác
            </button>
            <button
              type="button"
              className="auth-text-btn"
              disabled={resendCooldown > 0 || submitting}
              onClick={handleSendOtp}
            >
              {resendCooldown > 0 ? `Gửi lại OTP (${resendCooldown}s)` : "Gửi lại mã OTP"}
            </button>
          </div>

          <TextField
            label="Mật khẩu mới"
            name="newPassword"
            type="password"
            icon={LockIcon}
            placeholder="Tối thiểu 8 ký tự"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              setErrors((prev) => ({ ...prev, newPassword: undefined }));
            }}
            error={errors.newPassword}
          />

          <TextField
            label="Xác nhận mật khẩu mới"
            name="confirmPassword"
            type="password"
            icon={LockIcon}
            placeholder="Nhập lại mật khẩu mới"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }}
            error={errors.confirmPassword}
          />

          <Button type="submit" size="lg" fullWidth loading={submitting}>
            Đặt lại mật khẩu
          </Button>
        </form>
      )}

      <p className="auth-switch">
        Nhớ lại mật khẩu?
        <Link to="/login">Quay lại đăng nhập</Link>
      </p>
    </AuthCard>
  );
}
