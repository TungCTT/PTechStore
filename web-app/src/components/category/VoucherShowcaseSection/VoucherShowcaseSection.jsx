import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../../hooks/useAuth";
import useNotification from "../../../hooks/useNotification";
import {
  collectVoucher,
  getAvailableVouchers,
  getMyVouchers,
} from "../../../services/voucherService";
import { formatVND } from "../categoryData";
import "./VoucherShowcaseSection.css";

const formatDateVN = (dateStr) => {
  if (!dateStr) return "Không giới hạn";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("vi-VN").format(parsed);
};

const formatBadgeValue = (voucher) => {
  if (voucher.type === "PERCENTAGE") {
    return `${Number(voucher.value) || 0}%`;
  }
  const val = Number(voucher.value) || 0;
  if (val >= 1000000) {
    return `${+(val / 1000000).toFixed(1)}Tr`;
  }
  if (val >= 1000) {
    return `${Math.round(val / 1000)}K`;
  }
  return formatVND(val);
};

const formatVoucherTitle = (voucher) => {
  if (voucher.type === "PERCENTAGE") {
    return `Mã ${voucher.code} - Giảm ${Number(voucher.value) || 0}%`;
  }
  return `Mã ${voucher.code} - Giảm ${formatVND(voucher.value)}`;
};

const formatVoucherDesc = (voucher) => {
  const parts = [];
  if (voucher.type === "PERCENTAGE" && Number(voucher.maxDiscount) > 0) {
    parts.push(`Tối đa ${formatVND(voucher.maxDiscount)}`);
  }
  if (Number(voucher.minOrderValue) > 0) {
    parts.push(`Đơn từ ${formatVND(voucher.minOrderValue)}`);
  } else {
    parts.push("Áp dụng mọi đơn hàng");
  }
  return parts.join(" • ");
};

export default function VoucherShowcaseSection({ onNotify }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { showError, showSuccess } = useNotification();

  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allModalOpen, setAllModalOpen] = useState(false);
  const [collectedCodes, setCollectedCodes] = useState([]);
  const [collectingCode, setCollectingCode] = useState("");
  const [ruleVoucher, setRuleVoucher] = useState(null);

  useEffect(() => {
    if (!user?.id) {
      setCollectedCodes([]);
      return;
    }
    let active = true;
    getMyVouchers()
      .then((list) => {
        if (!active) return;
        const codes = (Array.isArray(list) ? list : []).map((v) =>
          String(v.code || "").trim().toUpperCase()
        );
        setCollectedCodes(codes);
      })
      .catch(() => {
        if (active) setCollectedCodes([]);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getAvailableVouchers()
      .then((list) => {
        if (active) {
          setVouchers(Array.isArray(list) ? list : []);
        }
      })
      .catch(() => {
        if (active) setVouchers([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!allModalOpen && !ruleVoucher) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (ruleVoucher) {
          setRuleVoucher(null);
        } else {
          setAllModalOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [allModalOpen, ruleVoucher]);

  const handleCollect = async (voucher) => {
    if (!user?.id) {
      showError("Vui lòng đăng nhập để thu thập mã giảm giá!");
      navigate("/login", { state: { from: location } });
      return;
    }

    const code = String(voucher.code || "").trim().toUpperCase();
    if (collectingCode === code) return;

    setCollectingCode(code);
    try {
      await collectVoucher(code);
      setCollectedCodes((prev) => (prev.includes(code) ? prev : [code, ...prev]));
      const msg = `Đã thu thập mã "${code}" vào kho voucher của bạn!`;
      if (onNotify) {
        onNotify(msg);
      } else {
        showSuccess(msg);
      }
    } catch (err) {
      showError(err?.message || "Không thể thu thập mã giảm giá này.");
    } finally {
      setCollectingCode("");
    }
  };

  const renderTicket = (v, isModalItem = false) => {
    const codeUpper = String(v.code || "").trim().toUpperCase();
    const isCollected = collectedCodes.includes(codeUpper);
    const remaining =
      v.usageLimit != null
        ? Math.max(0, Number(v.usageLimit) - (Number(v.usedCount) || 0))
        : null;

    return (
      <div
        key={v.id || v.code}
        className={`cat-voucher-ticket ${
          isModalItem ? "cat-voucher-ticket--modal" : ""
        }`}
      >
        <div className="cat-voucher-left">
          <span>Giảm</span>
          <strong>{formatBadgeValue(v)}</strong>
        </div>
        <div className="cat-voucher-mid">
          <h4>{formatVoucherTitle(v)}</h4>
          <p>{formatVoucherDesc(v)}</p>
          <span>
            Thời hạn thu thập: <strong>{formatDateVN(v.endDate)}</strong>
            {remaining !== null ? ` • Còn ${remaining} lượt` : ""}
          </span>
        </div>
        <div className="cat-voucher-right">
          <button
            type="button"
            className={`cat-voucher-btn ${isCollected ? "is-collected" : ""}`}
            disabled={isCollected || collectingCode === codeUpper}
            onClick={() => handleCollect(v)}
          >
            {isCollected
              ? "Đã lưu ✓"
              : collectingCode === codeUpper
                ? "Đang lưu..."
                : "Thu thập"}
          </button>
          <button
            type="button"
            className="voucher-showcase__rule-btn"
            onClick={() => setRuleVoucher(v)}
          >
            Xem thể lệ
          </button>
        </div>
      </div>
    );
  };

  if (!loading && vouchers.length === 0) {
    return null;
  }

  return (
    <div className="cat-block voucher-showcase">
      <div className="cat-head-between">
        <h3 className="cat-subsection-title">Ưu đãi &amp; voucher</h3>
        {vouchers.length > 0 && (
          <button
            type="button"
            className="cat-view-all-link voucher-showcase__toggle"
            onClick={() => setAllModalOpen(true)}
          >
            Xem tất cả ›
          </button>
        )}
      </div>

      {loading ? (
        <div className="voucher-showcase__loading">Đang tải mã giảm giá...</div>
      ) : (
        <div className="cat-vouchers-row">
          {vouchers.slice(0, 2).map((v) => renderTicket(v, false))}
        </div>
      )}

      {/* Popup Xem tất cả Ưu đãi & voucher */}
      {allModalOpen && (
        <div
          className="voucher-all-overlay"
          onClick={() => setAllModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="voucher-all-modal-title"
        >
          <div
            className="voucher-all-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="voucher-all-modal__head">
              <h3 id="voucher-all-modal-title">Ưu đãi &amp; voucher</h3>
              <button
                type="button"
                className="voucher-all-modal__close"
                onClick={() => setAllModalOpen(false)}
                aria-label="Đóng"
              >
                ✕
              </button>
            </div>

            <div className="voucher-all-modal__body">
              {vouchers.map((v) => renderTicket(v, true))}
            </div>

            <div className="voucher-all-modal__foot">
              <button
                type="button"
                className="voucher-all-modal__close-btn"
                onClick={() => setAllModalOpen(false)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup Xem thể lệ chi tiết */}
      {ruleVoucher && (
        <div
          className="voucher-rule-overlay"
          onClick={() => setRuleVoucher(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="voucher-rule-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="voucher-rule-modal__head">
              <h4>Thể lệ mã giảm giá {ruleVoucher.code}</h4>
              <button
                type="button"
                className="voucher-rule-modal__close"
                onClick={() => setRuleVoucher(null)}
                aria-label="Đóng"
              >
                ✕
              </button>
            </div>
            <ul className="voucher-rule-modal__list">
              <li>
                <span>Mã áp dụng:</span>
                <strong>{ruleVoucher.code}</strong>
              </li>
              <li>
                <span>Mức giảm:</span>
                <strong>
                  {ruleVoucher.type === "PERCENTAGE"
                    ? `Giảm ${Number(ruleVoucher.value) || 0}%${
                        Number(ruleVoucher.maxDiscount) > 0
                          ? ` (tối đa ${formatVND(ruleVoucher.maxDiscount)})`
                          : ""
                      }`
                    : `Giảm trực tiếp ${formatVND(ruleVoucher.value)}`}
                </strong>
              </li>
              <li>
                <span>Đơn tối thiểu:</span>
                <strong>
                  {Number(ruleVoucher.minOrderValue) > 0
                    ? formatVND(ruleVoucher.minOrderValue)
                    : "Không yêu cầu"}
                </strong>
              </li>
              <li>
                <span>Thời gian áp dụng:</span>
                <strong>
                  {formatDateVN(ruleVoucher.startDate)} –{" "}
                  {formatDateVN(ruleVoucher.endDate)}
                </strong>
              </li>
              {ruleVoucher.usageLimit != null && (
                <li>
                  <span>Lượt còn lại:</span>
                  <strong>
                    {Math.max(
                      0,
                      Number(ruleVoucher.usageLimit) -
                        (Number(ruleVoucher.usedCount) || 0)
                    )}{" "}
                    / {ruleVoucher.usageLimit}
                  </strong>
                </li>
              )}
            </ul>
            <div className="voucher-rule-modal__foot">
              <button
                type="button"
                className={`cat-voucher-btn voucher-rule-modal__cta ${
                  collectedCodes.includes(
                    String(ruleVoucher.code || "").trim().toUpperCase()
                  )
                    ? "is-collected"
                    : ""
                }`}
                disabled={collectedCodes.includes(
                  String(ruleVoucher.code || "").trim().toUpperCase()
                )}
                onClick={() => {
                  handleCollect(ruleVoucher);
                  setRuleVoucher(null);
                }}
              >
                {collectedCodes.includes(
                  String(ruleVoucher.code || "").trim().toUpperCase()
                )
                  ? "Đã thu thập vào kho voucher ✓"
                  : "Thu thập mã ngay"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
