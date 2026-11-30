import { Link, useNavigate } from "react-router-dom";
import Dropdown from "../../components/common/Dropdown/Dropdown";
import DropdownItem from "../../components/common/Dropdown/DropdownItem";
import {
  ChevronDownIcon,
  LogoutIcon,
  MapPinIcon,
  PackageIcon,
  StarIcon,
  TagIcon,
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
        <UserCircleIcon size={20} />
      </Link>
    );
  }

  return (
    <Dropdown
      align="right"
      panelClassName="account-menu__panel"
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
          <ChevronDownIcon size={16} />
        </button>
      )}
    >
      <Link to="/account" className="account-menu__member-card" role="menuitem">
        <UserAvatar user={user} />
        <div className="account-menu__member-info">
          <strong>{user.fullName}</strong>
          <span>
            {user.tierName ? `Hạng ${user.tierName}` : "Truy cập tài khoản PTech"}
          </span>
        </div>
        <span className="account-menu__member-arrow" aria-hidden="true">
          ›
        </span>
      </Link>

      <div className="account-menu__links">
        <DropdownItem to="/account?tab=orders" icon={PackageIcon}>
          Lịch sử mua hàng
        </DropdownItem>
        <DropdownItem to="/account?tab=addresses" icon={MapPinIcon}>
          Sổ địa chỉ
        </DropdownItem>
        <DropdownItem to="/account?tab=tiers" icon={StarIcon}>
          Hạng thành viên &amp; Ưu đãi
        </DropdownItem>
        <DropdownItem to="/account?tab=vouchers" icon={TagIcon}>
          Mã giảm giá
        </DropdownItem>
        <DropdownItem to="/account?tab=profile" icon={UserIcon}>
          Thông tin tài khoản
        </DropdownItem>
        <DropdownItem to="/account?tab=reviews" icon={StarIcon}>
          Đánh giá &amp; Bình luận
        </DropdownItem>
      </div>

      <div className="account-menu__footer">
        <DropdownItem icon={LogoutIcon} danger onClick={handleLogout}>
          Đăng xuất
        </DropdownItem>
      </div>
    </Dropdown>
  );
}
