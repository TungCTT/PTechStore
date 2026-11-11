import React from "react";
import Button from "../Button/Button";
import { IconAlert } from "../Icons/Icons";
import "./ConflictModal.css";

/**
 * Modal displayed when optimistic concurrency check detects that another admin
 * updated the same record while the current admin was editing it.
 */
function ConflictModal({
  conflict,
  onReloadLatest,
  onForceOverwrite,
  onCancel,
}) {
  if (!conflict) return null;

  return (
    <div className="ptech-conflict-backdrop" role="dialog" aria-modal="true">
      <div className="ptech-conflict-modal">
        <div className="ptech-conflict-header">
          <div className="ptech-conflict-icon">
            <IconAlert size={22} />
          </div>
          <div>
            <h3>Phát hiện xung đột dữ liệu (Nhiều người cùng sửa)</h3>
            <p>
              Một quản trị viên khác vừa cập nhật bản ghi này trên máy chủ trong lúc bạn đang chỉnh sửa.
            </p>
          </div>
        </div>

        <div className="ptech-conflict-comparison">
          <div className="ptech-conflict-box ptech-conflict-box--server">
            <h4>Dữ liệu mới nhất trên Máy chủ</h4>
            <pre>{JSON.stringify(conflict.latestServerData, null, 2)}</pre>
          </div>
          <div className="ptech-conflict-box ptech-conflict-box--local">
            <h4>Dữ liệu bạn đang nhập</h4>
            <pre>{JSON.stringify(conflict.localDraftData, null, 2)}</pre>
          </div>
        </div>

        <div className="ptech-conflict-actions">
          <Button variant="ghost" onClick={onCancel}>
            Đóng để xem lại
          </Button>
          <Button variant="outline" onClick={onReloadLatest}>
            Lấy dữ liệu mới nhất từ máy chủ
          </Button>
          <Button variant="primary" onClick={onForceOverwrite}>
            Vẫn lưu đè bằng dữ liệu của tôi
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ConflictModal;
