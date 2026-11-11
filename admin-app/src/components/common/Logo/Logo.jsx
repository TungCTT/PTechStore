import React from "react";
import { Link } from "react-router-dom";
import "./Logo.css";

function Logo({ to = "/", variant = "dark" }) {
  return (
    <Link to={to} className={`ptech-logo ptech-logo--${variant}`}>
      <span className="ptech-logo__brand">
        Ptech<span className="ptech-logo__dot">.</span>
      </span>
      <span className="ptech-logo__badge">Admin</span>
    </Link>
  );
}

export default Logo;
