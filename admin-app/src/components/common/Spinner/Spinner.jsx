import React from "react";
import "./Spinner.css";

function Spinner({ size = "md", label }) {
  return (
    <div className="ptech-spinner-wrap">
      <div className={`ptech-spinner ptech-spinner--${size}`} />
      {label && <span className="ptech-spinner-label">{label}</span>}
    </div>
  );
}

export default Spinner;
