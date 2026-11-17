import { useEffect, useState } from "react";
import { PASSWORD_MIN_LENGTH } from "../../../utils/validators";
import UserAvatar from "../../common/UserAvatar/UserAvatar";
import CreatePasswordForm from "../CreatePasswordForm/CreatePasswordForm";

export default function AccountProfileSection({
  user,
  onUpdateProfile,
  onUploadAvatar,
  onCreatePassword,
}) {
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setFullName(user?.fullName || "");
    setPhone(user?.phone || "");
  }, [user]);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      setProfileError("Họ và tên không được để trống.");
      return;
    }

    if (cleanPhone && !/^\d{9,11}$/.test(cleanPhone)) {
      setProfileError("Số điện thoại phải gồm 9 đến 11 chữ số.");
      return;
    }

    setSavingProfile(true);
    setProfileError("");
    try {
      await onUpdateProfile?.({
        fullName: cleanName,
        phone: cleanPhone || undefined,
      });
    } catch (err) {
      setProfileError(err?.message || "Không thể cập nhật thông tin.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileError("Vui lòng chọn tệp hình ảnh hợp lệ.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileError("Kích thước ảnh đại diện tối đa 5MB.");
      return;
    }

    setUploadingAvatar(true);
    setProfileError("");
    try {
      await onUploadAvatar?.(file);
    } catch (err) {
      setProfileError(err?.message || "Tải ảnh đại diện thất bại.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (newPassword.length < PASSWORD_MIN_LENGTH) {
      setPasswordError(`Mật khẩu mới phải có ít nhất ${PASSWORD_MIN_LENGTH} ký tự.`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setSavingPassword(true);
    setPasswordError("");
    try {
      await onUpdateProfile?.({ password: newPassword });
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(err?.message || "Không thể đổi mật khẩu.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="acc-profile-stack">
      <div className="acc-section-card">
        <div className="acc-section-head">
          <h2>Thông tin tài khoản</h2>
        </div>

        <div className="acc-avatar-row">
          <UserAvatar user={user} size="lg" />
          <div className="acc-avatar-actions">
            <strong>Ảnh đại diện</strong>
            <span>Định dạng JPG, PNG hoặc WebP (tối đa 5MB)</span>
            <label className="acc-btn acc-btn--outline-red acc-upload-label">
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                disabled={uploadingAvatar}
                hidden
              />
              {uploadingAvatar ? "Đang tải lên..." : "Đổi ảnh đại diện"}
            </label>
          </div>
        </div>

        <form className="acc-profile-form" onSubmit={handleSaveProfile}>
          <div className="acc-form-grid">
            <div className="acc-field">
              <label htmlFor="profile-fullname">Họ và tên</label>
              <input
                id="profile-fullname"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setProfileError("");
                }}
                placeholder="Nhập họ và tên"
              />
            </div>

            <div className="acc-field">
              <label htmlFor="profile-phone">Số điện thoại</label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setProfileError("");
                }}
                placeholder="Nhập số điện thoại (9-11 số)"
              />
            </div>
          </div>

          <div className="acc-field">
            <label htmlFor="profile-email">Email</label>
            <input
              id="profile-email"
              type="email"
              value={user?.email || ""}
              disabled
            />
          </div>

          {profileError && <p className="acc-form-error">{profileError}</p>}

          <div className="acc-form-actions">
            <button
              type="submit"
              className="acc-btn acc-btn--primary"
              disabled={savingProfile}
            >
              {savingProfile ? "Đang lưu..." : "Lưu thông tin"}
            </button>
          </div>
        </form>
      </div>

      <div className="acc-section-card">
        {user?.noPassword ? (
          <CreatePasswordForm onSubmit={onCreatePassword} />
        ) : (
          <form className="acc-profile-form" onSubmit={handleChangePassword}>
            <div className="acc-section-head">
              <h2>Đổi mật khẩu</h2>
            </div>
            <div className="acc-form-grid">
              <div className="acc-field">
                <label htmlFor="profile-new-password">Mật khẩu mới</label>
                <input
                  id="profile-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError("");
                  }}
                  placeholder="Tối thiểu 8 ký tự"
                />
              </div>
              <div className="acc-field">
                <label htmlFor="profile-confirm-password">Xác nhận mật khẩu mới</label>
                <input
                  id="profile-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordError("");
                  }}
                  placeholder="Nhập lại mật khẩu mới"
                />
              </div>
            </div>

            {passwordError && <p className="acc-form-error">{passwordError}</p>}

            <div className="acc-form-actions">
              <button
                type="submit"
                className="acc-btn acc-btn--primary"
                disabled={savingPassword}
              >
                {savingPassword ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
