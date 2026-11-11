import React from "react";
import "./DraftBanner.css";

function DraftBanner({ hasDraft, draftSavedAt, onClearDraft }) {
  if (!hasDraft && !draftSavedAt) return null;

  const formattedTime = draftSavedAt
    ? new Date(draftSavedAt).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  return (
    <div className="ptech-draft-banner">
      <div className="ptech-draft-banner__info">
        <span className="ptech-draft-banner__dot" />
        <span>
          Đã tự động lưu nháp trên thiết bị
          {formattedTime ? ` lúc ${formattedTime}` : ""} — không lo mất dữ liệu khi mất mạng hoặc tải lại trang.
        </span>
      </div>
      {onClearDraft && (
        <button
          type="button"
          className="ptech-draft-banner__btn"
          onClick={onClearDraft}
        >
          Xóa bản nháp
        </button>
      )}
    </div>
  );
}

export default DraftBanner;
