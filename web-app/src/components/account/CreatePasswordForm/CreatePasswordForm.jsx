import { useState } from "react";
import Button from "../../common/Button/Button";
import { LockIcon } from "../../common/Icons/Icons";
import TextField from "../../common/TextField/TextField";
import { PASSWORD_MIN_LENGTH } from "../../../utils/validators";
import "./CreatePasswordForm.css";

// `onSubmit(password)` should return a promise; the form shows a loading state until it settles.
export default function CreatePasswordForm({ onSubmit }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`Mật khẩu phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự`);
      return;
    }

    setSubmitting(true);
    await onSubmit(password);
    setSubmitting(false);
  };

  return (
    <form className="create-password" onSubmit={handleSubmit} noValidate>
      <h2>Tạo mật khẩu</h2>
      <p>Bạn đang đăng nhập bằng Google. Tạo mật khẩu để có thể đăng nhập bằng email.</p>
      <TextField
        label="Mật khẩu mới"
        type="password"
        icon={LockIcon}
        placeholder="Tối thiểu 8 ký tự"
        autoComplete="new-password"
        value={password}
        error={error}
        onChange={(event) => {
          setPassword(event.target.value);
          setError("");
        }}
      />
      <Button type="submit" fullWidth loading={submitting}>
        Tạo mật khẩu
      </Button>
    </form>
  );
}
