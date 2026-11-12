import React from "react";
import { Link } from "react-router-dom";
import "./Logo.css";

function Logo({ to = "/", variant = "light" }) {
  return (
    <Link to={to} className={`brand-logo brand-logo--${variant}`}>
      <span className="brand-logo__box">P</span>
      <span className="brand-logo__text">
        <strong>Ptech</strong>soft
      </span>
    </Link>
  );
}

export default Logo;
