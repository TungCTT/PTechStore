import React from "react";
import { getUserInitials } from "../../../utils/userDisplay";
import "./UserAvatar.css";

function UserAvatar({ user, size = "md" }) {
  return (
    <div className={`ptech-avatar ptech-avatar--${size}`}>
      {getUserInitials(user)}
    </div>
  );
}

export default UserAvatar;
