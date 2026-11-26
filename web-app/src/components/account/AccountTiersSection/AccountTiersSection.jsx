import { formatDateTimeVN, getNextTierInfo } from "../accountHelpers";

const TX_TYPE_META = {
  EARN: { label: "Tích điểm", badgeClass: "acc-badge--success" },
  REVOKE: { label: "Thu hồi điểm", badgeClass: "acc-badge--danger" },
  MANUAL_ADJUST: { label: "Điều chỉnh", badgeClass: "acc-badge--info" },
};

export default function AccountTiersSection({
  tiers = [],
  currentTierName = null,
  points = 0,
  pointHistory = [],
}) {
  const safePoints = Number(points) || 0;
  const { sortedTiers, currentTier, nextTier, pointsNeeded, progressPercent } =
    getNextTierInfo(tiers, safePoints, currentTierName);

  return (
    <div className="acc-section-card">
      <div className="acc-section-head">
        <h2>Hạng thành viên &amp; Ưu đãi</h2>
      </div>

      <div className="acc-tier-banner">
        <div className="acc-tier-banner-top">
          <div>
            <span className="acc-tier-label">Hạng hiện tại của bạn</span>
            <h3 className="acc-tier-name">
              {currentTier?.tierName || currentTierName || "Thành viên PTech"}
            </h3>
          </div>
          <div className="acc-tier-points-box">
            <strong>{safePoints.toLocaleString("vi-VN")} điểm</strong>
            {currentTier?.discountRate > 0 && (
              <span>Giảm {currentTier.discountRate}% tự động mỗi đơn</span>
            )}
          </div>
        </div>

        {nextTier ? (
          <div className="acc-tier-progress-wrap">
            <div className="acc-tier-progress-bar">
              <div
                className="acc-tier-progress-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="acc-tier-progress-text">
              Cần thêm <strong>{pointsNeeded.toLocaleString("vi-VN")} điểm</strong> để
              lên hạng <strong>{nextTier.tierName}</strong>
              {nextTier.discountRate > 0
                ? ` (ưu đãi ${nextTier.discountRate}% khi đặt hàng)`
                : ""}
            </p>
          </div>
        ) : (
          <p className="acc-tier-progress-text">
            {sortedTiers.length > 0
              ? "Bạn đang ở hạng thành viên cao nhất của PTechStore!"
              : "Tích điểm qua mỗi đơn hàng để nhận ưu đãi thành viên."}
          </p>
        )}
      </div>

      {sortedTiers.length === 0 ? (
        <div className="acc-empty-box">
          <p>Hiện chưa có bảng hạng thành viên nào được thiết lập.</p>
        </div>
      ) : (
        <div className="acc-tiers-grid">
          {sortedTiers.map((tier) => {
            const isCurrent =
              currentTier?.id === tier.id ||
              currentTierName?.toLowerCase() === tier.tierName?.toLowerCase();

            return (
              <div
                key={tier.id}
                className={`acc-tier-card ${isCurrent ? "is-current" : ""}`}
              >
                <div className="acc-tier-card-head">
                  <strong>{tier.tierName}</strong>
                  {isCurrent && (
                    <span className="acc-badge acc-badge--primary-red">Hiện tại</span>
                  )}
                </div>
                <div className="acc-tier-card-meta">
                  <span>Từ {(Number(tier.minPoints) || 0).toLocaleString("vi-VN")} điểm</span>
                  <span className="acc-tier-rate">Giảm {tier.discountRate || 0}%</span>
                </div>
                {tier.description && (
                  <p className="acc-tier-card-desc">{tier.description}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="acc-point-history-wrap">
        <div className="acc-section-head">
          <h2>Lịch sử điểm thành viên</h2>
          <span className="acc-point-rule-note">
            1 điểm / 100.000 VNĐ giá trị đơn hàng sau giảm giá (không gồm phí ship)
          </span>
        </div>

        {pointHistory.length === 0 ? (
          <div className="acc-empty-box acc-empty-box--compact">
            <p>Bạn chưa có giao dịch tích điểm hoặc thu hồi điểm nào.</p>
          </div>
        ) : (
          <div className="acc-point-history-list">
            {pointHistory.map((tx) => {
              const typeMeta = TX_TYPE_META[tx.type] || {
                label: tx.type,
                badgeClass: "acc-badge--muted",
              };
              const delta = Number(tx.pointsDelta) || 0;
              const isPositive = delta >= 0;
              const tierChanged =
                tx.tierBefore && tx.tierAfter && tx.tierBefore !== tx.tierAfter;

              return (
                <div key={tx.id} className="acc-point-history-row">
                  <div className="acc-point-history-left">
                    <div className="acc-point-history-top">
                      <span className={`acc-badge ${typeMeta.badgeClass}`}>
                        {typeMeta.label}
                      </span>
                      {tx.orderCode && (
                        <strong className="acc-point-history-ref">
                          Đơn #{tx.orderCode}
                        </strong>
                      )}
                      {tx.refundTicketCode && (
                        <span className="acc-point-history-ticket">
                          Phiếu {tx.refundTicketCode}
                        </span>
                      )}
                      {tierChanged && (
                        <span className="acc-point-tier-change">
                          {tx.tierBefore} → {tx.tierAfter}
                        </span>
                      )}
                    </div>
                    {tx.note && <p className="acc-point-history-note">{tx.note}</p>}
                    <span className="acc-point-history-time">
                      {formatDateTimeVN(tx.createdAt)}
                    </span>
                  </div>
                  <div className="acc-point-history-right">
                    <strong
                      className={`acc-point-delta ${
                        isPositive ? "is-positive" : "is-negative"
                      }`}
                    >
                      {isPositive ? "+" : ""}
                      {delta.toLocaleString("vi-VN")} điểm
                    </strong>
                    <span className="acc-point-balance">
                      Số dư: {(Number(tx.balanceAfter) || 0).toLocaleString("vi-VN")} điểm
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
