import CreatePasswordForm from "../../components/account/CreatePasswordForm/CreatePasswordForm";
import UserAvatar from "../../components/common/UserAvatar/UserAvatar";
import useAuth from "../../hooks/useAuth";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch } from "../../redux/hooks";
import { createPassword } from "../../redux/slices/authSlice";
import "./Account.css";

export default function Account() {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { showError, showSuccess } = useNotification();

  const handleCreatePassword = async (password) => {
    try {
      await dispatch(createPassword(password)).unwrap();
      showSuccess("Đã tạo mật khẩu, bạn có thể dùng email và mật khẩu để đăng nhập.");
    } catch (error) {
      showError(error.message);
    }
  };

  return (
    <section className="account container">
      <div className="account__card">
        <div className="account__profile">
          <UserAvatar user={user} size="lg" />
          <div>
            <h1 className="account__name">{user.fullName}</h1>
            <p className="account__email">{user.email}</p>
          </div>
        </div>

        <ul className="account__chips">
          {user.roles?.map((role) => (
            <li key={role.id} className="account__chip">
              {role.name}
            </li>
          ))}
          {user.tierName && (
            <li className="account__chip account__chip--tier">
              Hạng {user.tierName} · {user.points ?? 0} điểm
            </li>
          )}
        </ul>

        {user.noPassword && <CreatePasswordForm onSubmit={handleCreatePassword} />}
      </div>
    </section>
  );
}
