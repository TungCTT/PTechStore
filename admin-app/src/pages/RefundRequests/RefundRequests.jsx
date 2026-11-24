import React, { useState, useMemo, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import {
  upsertRefundRequest,
  fetchAllAdminData,
} from "../../redux/slices/adminDataSlice";
import {
  getRefundRequestById,
  updateRefundStatus,
} from "../../services/refundService";
import { computeSnapshotHash } from "../../services/concurrencyService";
import { broadcastAdminMutation } from "../../hooks/useMultiTabSync";
import useNotification from "../../hooks/useNotification";
import { normalizeSearchText } from "../../utils/slugify";
import {
  formatCurrency,
  formatDateTime,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  getRefundStatusMeta,
  PAYMENT_METHOD_LABELS,
} from "../../utils/formatters";
import { applyConditions } from "../../utils/filterConditions";
import { exportRowsToCsv } from "../../utils/exportCsv";
import FilterBar from "../../components/common/FilterBar/FilterBar";
import DataTable from "../../components/common/DataTable/DataTable";
import Button from "../../components/common/Button/Button";
import ConflictModal from "../../components/common/ConflictModal/ConflictModal";
import "./RefundRequests.css";

const REFUND_STATUSES = [
  "PENDING",
  "APPROVED",
  "REFUNDED",
  "REJECTED",
  "CANCELLED",
];

function RefundRequests() {
  const dispatch = useAppDispatch();
  const { isFormTabActive, openFormTab, closeFormTab } = useOutletContext();
  const refundRequests = useAppSelector(
    (state) => state.adminData.refundRequests || []
  );
  const { showSuccess, showError } = useNotification();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [onlyPending, setOnlyPending] = useState(false);
  const [advConditions, setAdvConditions] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [adminNoteDraft, setAdminNoteDraft] = useState("");
  const [submittingStatus, setSubmittingStatus] = useState("");
  const [conflictState, setConflictState] = useState(null);

  const kpiStats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let refunded = 0;
    let refundedTotalAmount = 0;

    refundRequests.forEach((r) => {
      if (r.status === "PENDING") pending += 1;
      else if (r.status === "APPROVED") approved += 1;
      else if (r.status === "REFUNDED") {
        refunded += 1;
        refundedTotalAmount += Number(r.refundAmount) || 0;
      }
    });

    return {
      total: refundRequests.length,
      pending,
      approved,
      refunded,
      refundedTotalAmount,
    };
  }, [refundRequests]);

  const handleOpenDetailTab = useCallback(
    (req) => {
      setSelectedRequest(req);
      setAdminNoteDraft(req.adminNote || "");
      openFormTab(`#Phiếu #${req.ticketCode}`);
    },
    [openFormTab]
  );

  const handleUpdateRefundStatus = useCallback(
    async (nextStatus, overrideNote = null, forceOverwrite = false) => {
      const targetReq = selectedRequest;
      if (!targetReq) return;

      const noteText = (overrideNote !== null ? overrideNote : adminNoteDraft).trim();
      if (nextStatus === "REJECTED" && !noteText) {
        showError("Vui lòng nhập lý do từ chối vào ô Ghi chú xử lý.");
        return;
      }

      const baseHash = computeSnapshotHash(targetReq, ["status", "adminNote"]);
      const payload = {
        status: nextStatus,
        adminNote: noteText || null,
      };

      setSubmittingStatus(nextStatus);
      try {
        const updated = await updateRefundStatus(targetReq.id, payload, {
          baseHash,
          forceOverwrite,
        });
        dispatch(upsertRefundRequest(updated));
        setSelectedRequest(updated);
        setAdminNoteDraft(updated.adminNote || "");

        if (nextStatus === "REFUNDED") {
          dispatch(fetchAllAdminData({ silent: true }));
        }

        const stLabel = getRefundStatusMeta(nextStatus).label;
        broadcastAdminMutation({
          summary: `Phiếu hoàn tiền #${updated.ticketCode} chuyển sang ${stLabel}`,
        });
        showSuccess(
          `Đã cập nhật phiếu #${updated.ticketCode} sang trạng thái "${stLabel}".`
        );
        setConflictState(null);
      } catch (err) {
        if (err.isConflict) {
          setConflictState({
            requestId: targetReq.id,
            latestServerData: err.latestData || err.latestServerData,
            localDraftData: payload,
          });
        } else {
          showError(err.message || "Không thể cập nhật phiếu hoàn tiền.");
        }
      } finally {
        setSubmittingStatus("");
      }
    },
    [adminNoteDraft, dispatch, selectedRequest, showError, showSuccess]
  );

  const advancedFields = useMemo(
    () => [
      {
        key: "ticketCode",
        label: "Ticket Code",
        type: "text",
        getValue: (r) => r.ticketCode || "",
      },
      {
        key: "orderCode",
        label: "Order Code",
        type: "text",
        getValue: (r) => r.orderCode || "",
      },
      {
        key: "paymentMethod",
        label: "Payment Method",
        type: "select",
        options: Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({
          value,
          label,
        })),
        getValue: (r) => r.paymentMethod || "",
      },
      {
        key: "refundAmount",
        label: "Refund Amount",
        type: "number",
        getValue: (r) => Number(r.refundAmount) || 0,
      },
      {
        key: "createdAt",
        label: "Created Date",
        type: "date",
        getValue: (r) => r.createdAt,
      },
    ],
    []
  );

  const filteredList = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    const base = refundRequests.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (onlyPending && r.status !== "PENDING") return false;
      if (!q) return true;
      return (
        normalizeSearchText(r.ticketCode || "").includes(q) ||
        normalizeSearchText(r.orderCode || "").includes(q) ||
        normalizeSearchText(r.userFullName || "").includes(q) ||
        normalizeSearchText(r.userEmail || "").includes(q) ||
        normalizeSearchText(r.contactPhone || "").includes(q) ||
        normalizeSearchText(r.reason || "").includes(q)
      );
    });
    return applyConditions(base, advConditions, advancedFields);
  }, [
    advConditions,
    advancedFields,
    onlyPending,
    refundRequests,
    searchQuery,
    statusFilter,
  ]);

  const columns = useMemo(
    () => [
      {
        key: "ticketCode",
        title: "Ticket Code",
        width: "13%",
        sortValue: (r) => r.ticketCode || "",
        exportValue: (r) => r.ticketCode || "",
        render: (r) => (
          <button
            type="button"
            className="text-link mono"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenDetailTab(r);
            }}
          >
            {r.ticketCode}
          </button>
        ),
      },
      {
        key: "orderCode",
        title: "Order Code",
        width: "13%",
        sortValue: (r) => r.orderCode || "",
        exportValue: (r) => r.orderCode || "",
        render: (r) => <span className="mono">#{r.orderCode}</span>,
      },
      {
        key: "userFullName",
        title: "Customer & Contact",
        width: "20%",
        sortValue: (r) => r.userFullName || "",
        exportValue: (r) => `${r.userFullName || ""} (${r.contactPhone || ""})`,
        render: (r) => (
          <div>
            <strong>{r.userFullName || "Khách hàng"}</strong>
            <div className="text-muted">SĐT: {r.contactPhone}</div>
          </div>
        ),
      },
      {
        key: "refundAmount",
        title: "Refund Amount",
        width: "12%",
        sortValue: (r) => Number(r.refundAmount) || 0,
        exportValue: (r) => Number(r.refundAmount) || 0,
        render: (r) => <strong>{formatCurrency(r.refundAmount)}</strong>,
      },
      {
        key: "paymentMethod",
        title: "Method",
        width: "12%",
        sortValue: (r) => r.paymentMethod || "",
        exportValue: (r) =>
          PAYMENT_METHOD_LABELS[r.paymentMethod] || r.paymentMethod || "",
        render: (r) =>
          PAYMENT_METHOD_LABELS[r.paymentMethod] || r.paymentMethod || "—",
      },
      {
        key: "status",
        title: "Status",
        width: "11%",
        sortValue: (r) => r.status || "",
        exportValue: (r) => getRefundStatusMeta(r.status).label,
        render: (r) => {
          const meta = getRefundStatusMeta(r.status);
          return (
            <span className={`status-tag tone-${meta.tone}`}>{meta.label}</span>
          );
        },
      },
      {
        key: "deliveredAt",
        title: "Delivered At",
        width: "10%",
        sortValue: (r) => r.deliveredAt || "",
        exportValue: (r) => formatDateTime(r.deliveredAt),
        render: (r) => formatDateTime(r.deliveredAt),
      },
      {
        key: "createdAt",
        title: "Created At",
        width: "9%",
        sortValue: (r) => r.createdAt || "",
        exportValue: (r) => formatDateTime(r.createdAt),
        render: (r) => formatDateTime(r.createdAt),
      },
    ],
    [handleOpenDetailTab]
  );

  const isTerminalStatus =
    selectedRequest &&
    ["REFUNDED", "REJECTED", "CANCELLED"].includes(selectedRequest.status);

  return (
    <div className="refund-page">
      <ConflictModal
        conflict={conflictState}
        onCancel={() => setConflictState(null)}
        onReloadLatest={async () => {
          if (!conflictState) return;
          try {
            const latest = await getRefundRequestById(conflictState.requestId);
            dispatch(upsertRefundRequest(latest));
            setSelectedRequest(latest);
            setAdminNoteDraft(latest.adminNote || "");
            setConflictState(null);
            showSuccess("Đã tải trạng thái phiếu hoàn tiền mới nhất.");
          } catch (err) {
            showError(err.message);
          }
        }}
        onForceOverwrite={() => {
          if (!conflictState) return;
          handleUpdateRefundStatus(
            conflictState.localDraftData.status,
            conflictState.localDraftData.adminNote || "",
            true
          );
        }}
      />

      {!isFormTabActive && (
        <>
          <div className="refund-kpi-strip">
            <div className="refund-kpi-card">
              <span className="refund-kpi-card__label">Tổng phiếu hoàn</span>
              <span className="refund-kpi-card__value">{kpiStats.total}</span>
            </div>
            <div className="refund-kpi-card refund-kpi-card--warning">
              <span className="refund-kpi-card__label">Chờ duyệt</span>
              <span className="refund-kpi-card__value">{kpiStats.pending}</span>
            </div>
            <div className="refund-kpi-card refund-kpi-card--info">
              <span className="refund-kpi-card__label">Đã duyệt (Chờ hoàn)</span>
              <span className="refund-kpi-card__value">{kpiStats.approved}</span>
            </div>
            <div className="refund-kpi-card refund-kpi-card--success">
              <span className="refund-kpi-card__label">Đã hoàn tiền</span>
              <span className="refund-kpi-card__value">{kpiStats.refunded}</span>
            </div>
            <div className="refund-kpi-card refund-kpi-card--crimson">
              <span className="refund-kpi-card__label">Tổng tiền đã hoàn</span>
              <span className="refund-kpi-card__value">
                {formatCurrency(kpiStats.refundedTotalAmount)}
              </span>
            </div>
          </div>

          <FilterBar
            searchLabel="Tìm theo Mã phiếu, Mã đơn, Khách hàng, SĐT, Lý do"
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            statusLabel="Trạng thái phiếu"
            statusOptions={REFUND_STATUSES.map((st) => ({
              value: st,
              label: getRefundStatusMeta(st).label,
            }))}
            statusValue={statusFilter}
            onStatusChange={setStatusFilter}
            toggleLabel="Chỉ phiếu chờ duyệt"
            toggleChecked={onlyPending}
            onToggleChange={setOnlyPending}
            advancedFields={advancedFields}
            conditions={advConditions}
            onConditionChange={(key, nextVal) =>
              setAdvConditions((prev) => ({ ...prev, [key]: nextVal }))
            }
            onClearConditions={() => setAdvConditions({})}
            onClearAll={() => {
              setSearchQuery("");
              setStatusFilter("");
              setOnlyPending(false);
              setAdvConditions({});
            }}
          />

          <DataTable
            columns={columns}
            rows={filteredList}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onRowClick={handleOpenDetailTab}
            onViewSelected={() => {
              const found = filteredList.find((r) => r.id === selectedIds[0]);
              if (found) handleOpenDetailTab(found);
            }}
            onExportCsv={() =>
              exportRowsToCsv("ptech_refund_requests", columns, filteredList)
            }
            emptyText="Chưa có phiếu yêu cầu hoàn tiền nào phù hợp."
          />
        </>
      )}

      {isFormTabActive && selectedRequest && (
        <div className="refund-detail-sheet">
          <div className="refund-detail-head">
            <div>
              <h2>
                <span>Phiếu hoàn tiền #{selectedRequest.ticketCode}</span>
                <span
                  className={`status-tag tone-${
                    getRefundStatusMeta(selectedRequest.status).tone
                  }`}
                >
                  {getRefundStatusMeta(selectedRequest.status).label}
                </span>
              </h2>
              <p>
                Tạo lúc: <strong>{formatDateTime(selectedRequest.createdAt)}</strong>{" "}
                • Mã đơn: <strong className="mono">#{selectedRequest.orderCode}</strong>
              </p>
            </div>
            <Button size="sm" variant="ghost" onClick={closeFormTab}>
              ← Quay lại #Hoàn tiền(Main)
            </Button>
          </div>

          <div className="refund-info-grid">
            <div className="refund-info-card">
              <h3 className="refund-info-card__title">Thông tin khách hàng & liên hệ</h3>
              <div className="refund-kv-list">
                <div className="refund-kv-row">
                  <span className="refund-kv-row__key">Khách hàng:</span>
                  <strong className="refund-kv-row__val">
                    {selectedRequest.userFullName || "—"}
                  </strong>
                </div>
                <div className="refund-kv-row">
                  <span className="refund-kv-row__key">Email tài khoản:</span>
                  <span className="refund-kv-row__val">
                    {selectedRequest.userEmail || "—"}
                  </span>
                </div>
                <div className="refund-kv-row">
                  <span className="refund-kv-row__key">SĐT liên lạc trên phiếu:</span>
                  <strong className="refund-kv-row__val mono">
                    {selectedRequest.contactPhone || "—"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="refund-info-card">
              <h3 className="refund-info-card__title">Thông tin đơn hàng & thanh toán</h3>
              <div className="refund-kv-list">
                <div className="refund-kv-row">
                  <span className="refund-kv-row__key">Số tiền yêu cầu hoàn:</span>
                  <strong className="refund-kv-row__val">
                    {formatCurrency(selectedRequest.refundAmount)}
                  </strong>
                </div>
                <div className="refund-kv-row">
                  <span className="refund-kv-row__key">Phương thức thanh toán:</span>
                  <span className="refund-kv-row__val">
                    {PAYMENT_METHOD_LABELS[selectedRequest.paymentMethod] ||
                      selectedRequest.paymentMethod}
                  </span>
                </div>
                <div className="refund-kv-row">
                  <span className="refund-kv-row__key">Mã giao dịch:</span>
                  <span className="refund-kv-row__val mono">
                    {selectedRequest.transactionCode || "Không có (COD)"}
                  </span>
                </div>
                <div className="refund-kv-row">
                  <span className="refund-kv-row__key">Trạng thái đơn / TT:</span>
                  <span className="refund-kv-row__val">
                    {getOrderStatusMeta(selectedRequest.orderStatus).label} ·{" "}
                    {getPaymentStatusMeta(selectedRequest.orderPaymentStatus).label}
                  </span>
                </div>
                <div className="refund-kv-row">
                  <span className="refund-kv-row__key">Ngày giao hàng:</span>
                  <span className="refund-kv-row__val">
                    {formatDateTime(selectedRequest.deliveredAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="refund-reason-box">
            <div className="refund-reason-box__label">Lý do khách hàng yêu cầu hoàn tiền</div>
            <p className="refund-reason-box__text">{selectedRequest.reason}</p>
          </div>

          <div>
            <h3 className="refund-section-title">Sản phẩm trong đơn hàng</h3>
            <div className="dt-scroll">
              <table className="dt-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Tên sản phẩm</th>
                    <th>Đơn giá</th>
                    <th>Số lượng</th>
                    <th>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedRequest.orderItems || []).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="dt-empty">
                        Không có dữ liệu sản phẩm.
                      </td>
                    </tr>
                  ) : (
                    (selectedRequest.orderItems || []).map((item) => (
                      <tr key={item.id || item.variantId}>
                        <td className="mono">{item.sku || "—"}</td>
                        <td>{item.itemName || "Sản phẩm"}</td>
                        <td>{formatCurrency(item.unitPrice)}</td>
                        <td>{item.quantity}</td>
                        <td>
                          <strong>{formatCurrency(item.subtotal)}</strong>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="refund-process-card">
            <div className="refund-process-card__head">
              <h3>Xử lý phiếu hoàn tiền</h3>
              {selectedRequest.processedBy && (
                <span className="refund-process-meta">
                  Cập nhật bởi <strong>{selectedRequest.processedBy}</strong> lúc{" "}
                  {formatDateTime(selectedRequest.processedAt)}
                </span>
              )}
            </div>

            <div className="refund-note-field">
              <label htmlFor="refund-admin-note">
                Ghi chú xử lý / Lý do từ chối (tùy chọn khi duyệt, bắt buộc nếu từ chối)
              </label>
              <textarea
                id="refund-admin-note"
                className="refund-note-textarea"
                placeholder="VD: Đã liên hệ khách xác nhận STK Vietcombank, chờ nhận máy kiểm định..."
                value={adminNoteDraft}
                disabled={isTerminalStatus || Boolean(submittingStatus)}
                onChange={(e) => setAdminNoteDraft(e.target.value)}
              />
            </div>

            <div className="refund-process-actions">
              {selectedRequest.status === "PENDING" && (
                <>
                  <Button
                    variant="primary"
                    loading={submittingStatus === "APPROVED"}
                    disabled={Boolean(submittingStatus)}
                    onClick={() => handleUpdateRefundStatus("APPROVED")}
                  >
                    Duyệt yêu cầu
                  </Button>
                  <Button
                    variant="danger"
                    loading={submittingStatus === "REJECTED"}
                    disabled={Boolean(submittingStatus)}
                    onClick={() => handleUpdateRefundStatus("REJECTED")}
                  >
                    Từ chối
                  </Button>
                  <Button
                    variant="outline"
                    loading={submittingStatus === "CANCELLED"}
                    disabled={Boolean(submittingStatus)}
                    onClick={() => handleUpdateRefundStatus("CANCELLED")}
                  >
                    Hủy phiếu
                  </Button>
                </>
              )}

              {selectedRequest.status === "APPROVED" && (
                <>
                  <Button
                    variant="dark"
                    loading={submittingStatus === "REFUNDED"}
                    disabled={Boolean(submittingStatus)}
                    onClick={() => handleUpdateRefundStatus("REFUNDED")}
                  >
                    Xác nhận đã hoàn tiền
                  </Button>
                  <Button
                    variant="danger"
                    loading={submittingStatus === "REJECTED"}
                    disabled={Boolean(submittingStatus)}
                    onClick={() => handleUpdateRefundStatus("REJECTED")}
                  >
                    Từ chối
                  </Button>
                  <Button
                    variant="outline"
                    loading={submittingStatus === "CANCELLED"}
                    disabled={Boolean(submittingStatus)}
                    onClick={() => handleUpdateRefundStatus("CANCELLED")}
                  >
                    Hủy phiếu
                  </Button>
                </>
              )}

              {isTerminalStatus && (
                <span className="text-muted">
                  Phiếu đã ở trạng thái kết thúc (
                  {getRefundStatusMeta(selectedRequest.status).label}), không thể thay
                  đổi thêm.
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RefundRequests;
