import { getInitials } from "../../../utils/userDisplay";
import "./UserAvatar.css";

export default function UserAvatar({ user, size = "sm" }) {
  return (
    <span className={`user-avatar user-avatar--${size}`}>
      {user.avatarUrl ? (
        <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" />
      ) : (
        getInitials(user.fullName)
      )}
    </span>
  );
}
