import { useCallback, useEffect, useState } from "react";
import { formatVND } from "../../category/categoryData";
import useAuth from "../../../hooks/useAuth";
import { getToken } from "../../../services/localStorageService";
import {
  getAvailableVouchers,
  getCollectedVoucherCodes,
  previewVoucherDiscount,
} from "../../../services/voucherService";
import "./VoucherModal.css";

const formatDateVN = (dateStr) => {
  if (!dateStr) return "";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("vi-VN").format(parsed);
};

const formatVoucherBenefit = (voucher) => {
  if (!voucher) return "";
  if (voucher.type === "PERCENTAGE") {
    const cap = voucher.maxDiscount
      ? ` (tối đa ${formatVND(voucher.maxDiscount)})`
      : "";
    return `Giảm ${voucher.value}%${cap}`;
  }
  return `Giảm ${formatVND(voucher.value)}`;
};

export default function VoucherModal({
  open,
  subtotal = 0,
  appliedVoucher = null,
  onClose,
  onConfirm,
}) {
  const { user } = useAuth();
  const [codeInput, setCodeInput] = useState("");
  const [vouchers, setVouchers] = useState([]);
  const [collectedCodes, setCollectedCodes] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [draftApplied, setDraftApplied] = useState(null);

  useEffect(() => {
    if (!open) return;

    setCodeInput(appliedVoucher?.code || "");
    setDraftApplied(appliedVoucher || null);
    setErrorMsg("");
    setCollectedCodes(getCollectedVoucherCodes(user?.id));

    if (!getToken()) {
      setVouchers([]);
      return;
    }

    let active = true;
    setLoadingList(true);
    getAvailableVouchers()
      .then((list) => {
        if (active) {
          const safeList = Array.isArray(list) ? list : [];
          const collectedSet = new Set(getCollectedVoucherCodes(user?.id));
          safeList.sort((a, b) => {
            const aCol = collectedSet.has(String(a.code || "").toUpperCase()) ? 1 : 0;
            const bCol = collectedSet.has(String(b.code || "").toUpperCase()) ? 1 : 0;
            return bCol - aCol;
          });
          setVouchers(safeList);
        }
      })
      .catch(() => {
        if (active) {
          setVouchers([]);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingList(false);
        }
      });

    return () => {
      active = false;
    };
  }, [open, appliedVoucher, user?.id]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const validateAndPreviewCode = useCallback(
    async (rawCode) => {
      const normalized = String(rawCode || "").trim().toUpperCase();
      if (!normalized) {
        setDraftApplied(null);
        setErrorMsg("");
        return null;
      }

      if (!getToken()) {
        setErrorMsg("Vui lòng đăng nhập để áp dụng mã khuyến mãi.");
        return null;
      }

      if (subtotal <= 0) {
        setErrorMsg("Vui lòng chọn ít nhất 1 sản phẩm trong giỏ hàng trước khi áp dụng mã.");
        return null;
      }

      setPreviewing(true);
      setErrorMsg("");
      try {
        const result = await previewVoucherDiscount({
          code: normalized,
          subtotal,
        });
        const nextApplied = {
          voucherId: result.voucherId,
          code: result.code || normalized,
          discountAmount: Number(result.discountAmount) || 0,
          finalSubtotal: Number(result.finalSubtotal) || 0,
        };
        setDraftApplied(nextApplied);
        setCodeInput(nextApplied.code);
        return nextApplied;
      } catch (err) {
        setDraftApplied(null);
        setErrorMsg(err?.message || "Không thể áp dụng mã khuyến mãi này.");
        return null;
      } finally {
        setPreviewing(false);
      }
    },
    [subtotal]
  );

  const handleApplyInput = async (event) => {
    event?.preventDefault();
    await validateAndPreviewCode(codeInput);
  };

  const handleSelectVoucherCard = async (voucher) => {
    setCodeInput(voucher.code);
    await validateAndPreviewCode(voucher.code);
  };

  const handleConfirm = async () => {
    const trimmed = codeInput.trim().toUpperCase();
    if (!trimmed) {
      onConfirm?.(null);
      onClose?.();
      return;
    }

    if (draftApplied && draftApplied.code.toUpperCase() === trimmed) {
      onConfirm?.(draftApplied);
      onClose?.();
      return;
    }

    const result = await validateAndPreviewCode(trimmed);
    if (result) {
      onConfirm?.(result);
      onClose?.();
    }
  };

  if (!open) return null;

  return (
    <div
      className="voucher-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="voucher-modal-title"
    >
      <div className="voucher-modal" onClick={(e) => e.stopPropagation()}>
        <div className="voucher-modal__header">
          <h2 id="voucher-modal-title" className="voucher-modal__title">
            Nhập hoặc chọn mã khuyến mãi
          </h2>
          <button
            type="button"
            className="voucher-modal__close"
            onClick={onClose}
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <form className="voucher-modal__input-box" onSubmit={handleApplyInput}>
          <input
            type="text"
            value={codeInput}
            onChange={(e) => {
              const nextVal = e.target.value;
              setCodeInput(nextVal);
              setErrorMsg("");
              if (!nextVal.trim()) {
                setDraftApplied(null);
              }
            }}
            placeholder="Nhập mã khuyến mãi"
            aria-label="Nhập mã khuyến mãi"
          />
          <span className="voucher-modal__input-divider" aria-hidden="true" />
          <button
            type="submit"
            className={`voucher-modal__apply-btn ${
              codeInput.trim() ? "is-ready" : ""
            }`}
            disabled={!codeInput.trim() || previewing}
          >
            {previewing ? "Đang kiểm tra..." : "Áp dụng"}
          </button>
        </form>

        {errorMsg && <p className="voucher-modal__feedback is-error">{errorMsg}</p>}
        {!errorMsg && draftApplied && (
          <p className="voucher-modal__feedback is-success">
            Áp dụng mã <strong>{draftApplied.code}</strong>: giảm{" "}
            <strong>{formatVND(draftApplied.discountAmount)}</strong>
          </p>
        )}

        <div className="voucher-modal__body">
          {loadingList ? (
            <p className="voucher-modal__empty">Đang tải mã khuyến mãi...</p>
          ) : vouchers.length === 0 ? (
            <p className="voucher-modal__empty">Bạn chưa có mã khuyến mãi nào.</p>
          ) : (
            <div className="voucher-modal__list">
              {vouchers.map((voucher) => {
                const minOrder = Number(voucher.minOrderValue) || 0;
                const meetsMin = subtotal >= minOrder;
                const isSelected =
                  draftApplied?.code?.toUpperCase() === voucher.code?.toUpperCase();

                return (
                  <button
                    key={voucher.id || voucher.code}
                    type="button"
                    className={`voucher-card ${isSelected ? "is-selected" : ""} ${
                      !meetsMin ? "is-ineligible" : ""
                    }`}
                    onClick={() => handleSelectVoucherCard(voucher)}
                    disabled={previewing}
                  >
                    <div className="voucher-card__main">
                      <div className="voucher-card__top">
                        <span className="voucher-card__code">{voucher.code}</span>
                        {collectedCodes.includes(
                          String(voucher.code || "").toUpperCase()
                        ) && (
                          <span
                            style={{
                              fontSize: "10.5px",
                              fontWeight: 700,
                              padding: "2px 7px",
                              borderRadius: "999px",
                              background: "#ecfdf5",
                              color: "#059669",
                              border: "1px solid #a7f3d0",
                            }}
                          >
                            Đã thu thập
                          </span>
                        )}
                        <span className="voucher-card__benefit">
                          {formatVoucherBenefit(voucher)}
                        </span>
                      </div>
                      <div className="voucher-card__meta">
                        <span>
                          {minOrder > 0
                            ? `Đơn tối thiểu ${formatVND(minOrder)}`
                            : "Áp dụng mọi đơn hàng"}
                        </span>
                        {voucher.endDate && (
                          <span>HSD: {formatDateVN(voucher.endDate)}</span>
                        )}
                      </div>
                      {!meetsMin && subtotal > 0 && (
                        <span className="voucher-card__warn">
                          Mua thêm {formatVND(minOrder - subtotal)} để dùng mã này
                        </span>
                      )}
                    </div>
                    <span className="voucher-card__radio" aria-hidden="true">
                      {isSelected ? "✓" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="voucher-modal__footer">
          <button
            type="button"
            className="voucher-modal__confirm-btn"
            onClick={handleConfirm}
            disabled={previewing}
          >
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
}
