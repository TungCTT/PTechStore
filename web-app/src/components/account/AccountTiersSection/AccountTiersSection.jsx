import { getNextTierInfo } from "../accountHelpers";

export default function AccountTiersSection({
  tiers = [],
  currentTierName = null,
  points = 0,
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
    </div>
  );
}
