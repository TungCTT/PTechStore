const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{9,11}$/;

export const PASSWORD_MIN_LENGTH = 8;

const validateEmail = (email) => {
  if (!email.trim()) return "Vui lòng nhập email";
  if (!EMAIL_REGEX.test(email.trim())) return "Email không hợp lệ";
  return undefined;
};

const validatePassword = (password) => {
  if (!password) return "Vui lòng nhập mật khẩu";
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Mật khẩu phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự`;
  }
  return undefined;
};

const removeEmpty = (errors) =>
  Object.fromEntries(Object.entries(errors).filter(([, message]) => message));

export const validateLogin = ({ email, password }) =>
  removeEmpty({
    email: validateEmail(email),
    password: password ? undefined : "Vui lòng nhập mật khẩu",
  });

export const validateRegister = ({ fullName, phone, email, password, confirmPassword, agreed }) =>
  removeEmpty({
    fullName: fullName.trim() ? undefined : "Vui lòng nhập họ và tên",
    phone: phone.trim() && !PHONE_REGEX.test(phone.trim()) ? "Số điện thoại gồm 9–11 chữ số" : undefined,
    email: validateEmail(email),
    password: validatePassword(password),
    confirmPassword:
      confirmPassword !== password ? "Mật khẩu nhập lại không khớp" : undefined,
    agreed: agreed ? undefined : "Bạn cần đồng ý với điều khoản để tiếp tục",
  });

// 0 (weak) .. 4 (strong), used only for the strength meter on the register form.
export const getPasswordStrength = (password) => {
  let score = 0;
  if (password.length >= PASSWORD_MIN_LENGTH) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
};
