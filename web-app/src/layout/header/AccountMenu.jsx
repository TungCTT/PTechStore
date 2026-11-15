import { Link, useNavigate } from "react-router-dom";
import Dropdown from "../../components/common/Dropdown/Dropdown";
import DropdownItem from "../../components/common/Dropdown/DropdownItem";
import {
  ChevronDownIcon,
  LogoutIcon,
  UserCircleIcon,
  UserIcon,
} from "../../components/common/Icons/Icons";
import UserAvatar from "../../components/common/UserAvatar/UserAvatar";
import useAuth from "../../hooks/useAuth";
import { useAppDispatch } from "../../redux/hooks";
import { logoutUser } from "../../redux/slices/authSlice";
import { getGivenName } from "../../utils/userDisplay";
import "./AccountMenu.css";

export default function AccountMenu() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user, initializing, isAuthenticated } = useAuth();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate("/");
  };

  if (initializing) {
    return <span className="account-menu__skeleton" />;
  }

  if (!isAuthenticated) {
    return (
      <Link to="/login" className="header__btn header__btn--glass">
        <span className="header__btn-label">Đăng nhập</span>
        <UserCircleIcon size={30} />
      </Link>
    );
  }

  return (
    <Dropdown
      align="right"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          className="header__btn header__btn--glass"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={toggle}
        >
          <UserAvatar user={user} />
          <span className="header__btn-label">{getGivenName(user.fullName)}</span>
          <ChevronDownIcon size={24} />
        </button>
      )}
    >
      <div className="account-menu__head">
        <strong>{user.fullName}</strong>
        <span>{user.email}</span>
      </div>
      <DropdownItem to="/account" icon={UserIcon}>
        Tài khoản của tôi
      </DropdownItem>
      <DropdownItem icon={LogoutIcon} danger onClick={handleLogout}>
        Đăng xuất
      </DropdownItem>
    </Dropdown>
  );
}
