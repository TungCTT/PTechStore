import React, { useState, useEffect, useMemo, useCallback } from "react";
import useNotification from "../../hooks/useNotification";
import { normalizeSearchText } from "../../utils/slugify";
import { formatCurrency, formatDateTime } from "../../utils/formatters";
import { exportRowsToCsv } from "../../utils/exportCsv";
import {
  getVectorOverview,
  upsertSelectedVectors,
  deleteSelectedVectors,
  rebuildAllVectors,
} from "../../services/vectorService";
import FilterBar from "../../components/common/FilterBar/FilterBar";
import DataTable from "../../components/common/DataTable/DataTable";
import Button from "../../components/common/Button/Button";
import "./VectorManagement.css";

const SYNC_STATUS_META = {
  NEW: { label: "Mới (Chưa có vector)", tone: "info" },
  OUTDATED: { label: "Đã cập nhật", tone: "warning" },
  INACTIVE: { label: "Ngừng bán (INACTIVE)", tone: "danger" },
  ORPHAN: { label: "Đã xóa khỏi catalog", tone: "muted" },
  SYNCED: { label: "Đã đồng bộ", tone: "success" },
};

function VectorManagement() {
  const { showSuccess, showError } = useNotification();

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyAction, setBusyAction] = useState("");

  const [activeTab, setActiveTab] = useState("pending_upsert");
  const [selectedIds, setSelectedIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const fetchOverview = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setLoadError("");
      try {
        const data = await getVectorOverview();
        setOverview(data);
      } catch (err) {
        setLoadError(err.message || "Không thể tải trạng thái Vector DB.");
        if (silent) {
          showError(err.message || "Không thể tải trạng thái Vector DB.");
        }
      } finally {
        setLoading(false);
      }
    },
    [showError]
  );

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    setSelectedIds([]);
    setStatusFilter("");
  };

  const pendingUpsert = useMemo(
    () => overview?.pending_upsert || [],
    [overview]
  );
  const inactiveVectors = useMemo(
    () => overview?.inactive_vectors || [],
    [overview]
  );
  const syncedVectors = useMemo(
    () => overview?.synced_vectors || [],
    [overview]
  );
  const summary = overview?.summary || {
    total_admin_products: 0,
    active_products: 0,
    total_vectors: 0,
    pending_upsert_count: 0,
    new_count: 0,
    outdated_count: 0,
    inactive_vectors_count: 0,
    synced_count: 0,
  };

  const currentList = useMemo(() => {
    if (activeTab === "inactive_vectors") return inactiveVectors;
    if (activeTab === "synced_vectors") return syncedVectors;
    return pendingUpsert;
  }, [activeTab, inactiveVectors, pendingUpsert, syncedVectors]);

  const filteredList = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return currentList.filter((item) => {
      if (statusFilter && item.sync_status !== statusFilter) return false;
      if (!q) return true;
      return (
        normalizeSearchText(item.name || "").includes(q) ||
        normalizeSearchText(item.product_id || "").includes(q) ||
        normalizeSearchText(item.brand || "").includes(q) ||
        normalizeSearchText(item.category || "").includes(q) ||
        normalizeSearchText(item.change_reason || "").includes(q)
      );
    });
  }, [currentList, searchQuery, statusFilter]);

  const handleUpsertIds = async (ids) => {
    if (!ids.length || busyAction) return;
    setBusyAction("upsert");
    try {
      const res = await upsertSelectedVectors(ids);
      showSuccess(
        `Đã tạo / cập nhật thành công ${res.processed_count || 0} vector sản phẩm.`
      );
      setSelectedIds([]);
      await fetchOverview({ silent: true });
    } catch (err) {
      showError(err.message || "Cập nhật vector thất bại.");
    } finally {
      setBusyAction("");
    }
  };

  const handleDeleteIds = async (ids) => {
    if (!ids.length || busyAction) return;
    if (
      !window.confirm(
        `Xóa ${ids.length} vector sản phẩm ngừng bán khỏi Vector DB?`
      )
    ) {
      return;
    }
    setBusyAction("delete");
    try {
      const res = await deleteSelectedVectors(ids);
      showSuccess(`Đã xóa ${res.deleted_count || 0} vector khỏi cơ sở dữ liệu.`);
      setSelectedIds([]);
      await fetchOverview({ silent: true });
    } catch (err) {
      showError(err.message || "Xóa vector thất bại.");
    } finally {
      setBusyAction("");
    }
  };

  const handleRebuildAll = async () => {
    if (busyAction) return;
    if (
      !window.confirm(
        `Tạo lại toàn bộ vector cho ${summary.active_products} sản phẩm đang hoạt động (ACTIVE)?\nThao tác này sẽ xóa toàn bộ vector cũ (kể cả sản phẩm ngừng bán) và nạp lại bảng embedding mới.`
      )
    ) {
      return;
    }
    setBusyAction("rebuild");
    try {
      const res = await rebuildAllVectors();
      showSuccess(
        `Đã tạo lại hoàn chỉnh ${res.rebuilt_count || 0} vector sản phẩm vào DB.`
      );
      setSelectedIds([]);
      await fetchOverview({ silent: true });
    } catch (err) {
      showError(err.message || "Tạo lại toàn bộ vector thất bại.");
    } finally {
      setBusyAction("");
    }
  };

  const statusFilterOptions = useMemo(() => {
    if (activeTab === "pending_upsert") {
      return [
        { value: "NEW", label: SYNC_STATUS_META.NEW.label },
        { value: "OUTDATED", label: SYNC_STATUS_META.OUTDATED.label },
      ];
    }
    if (activeTab === "inactive_vectors") {
      return [
        { value: "INACTIVE", label: SYNC_STATUS_META.INACTIVE.label },
        { value: "ORPHAN", label: SYNC_STATUS_META.ORPHAN.label },
      ];
    }
    return [];
  }, [activeTab]);

  const columns = useMemo(
    () => [
      {
        key: "name",
        title: "Sản phẩm",
        width: "28%",
        sortValue: (r) => r.name || "",
        exportValue: (r) => `${r.name || ""} (${r.product_id || ""})`,
        render: (r) => (
          <div>
            <strong>{r.name || "Sản phẩm"}</strong>
            <div className="text-muted mono">{r.product_id}</div>
          </div>
        ),
      },
      {
        key: "brandCategory",
        title: "Hãng & Danh mục",
        width: "16%",
        sortValue: (r) => `${r.brand || ""} ${r.category || ""}`,
        exportValue: (r) => `${r.brand || ""} / ${r.category || ""}`,
        render: (r) => (
          <div>
            <div>{r.brand || "—"}</div>
            <div className="text-muted">{r.category || "—"}</div>
          </div>
        ),
      },
      {
        key: "min_price",
        title: "Khoảng giá",
        width: "14%",
        sortValue: (r) => Number(r.min_price) || 0,
        exportValue: (r) =>
          r.min_price === r.max_price
            ? formatCurrency(r.min_price)
            : `${formatCurrency(r.min_price)} - ${formatCurrency(r.max_price)}`,
        render: (r) => (
          <span>
            {r.min_price === r.max_price
              ? formatCurrency(r.min_price)
              : `${formatCurrency(r.min_price)} – ${formatCurrency(r.max_price)}`}
          </span>
        ),
      },
      {
        key: "total_stock",
        title: "Tồn kho",
        width: "9%",
        sortValue: (r) => Number(r.total_stock) || 0,
        exportValue: (r) => Number(r.total_stock) || 0,
        render: (r) => (
          <span
            className={`status-tag tone-${r.in_stock ? "success" : "muted"}`}
          >
            {r.in_stock ? `Còn (${r.total_stock})` : "Hết hàng"}
          </span>
        ),
      },
      {
        key: "sync_status",
        title: "Trạng thái Vector",
        width: "15%",
        sortValue: (r) => r.sync_status || "",
        exportValue: (r) =>
          SYNC_STATUS_META[r.sync_status]?.label || r.sync_status || "",
        render: (r) => {
          const meta = SYNC_STATUS_META[r.sync_status] || {
            label: r.sync_status || "—",
            tone: "muted",
          };
          return (
            <span className={`status-tag tone-${meta.tone}`}>{meta.label}</span>
          );
        },
      },
      {
        key: "change_reason",
        title: activeTab === "synced_vectors" ? "Cập nhật Vector" : "Chi tiết",
        width: "18%",
        sortValue: (r) =>
          activeTab === "synced_vectors"
            ? r.vector_updated_at || ""
            : r.change_reason || "",
        exportValue: (r) =>
          activeTab === "synced_vectors"
            ? formatDateTime(r.vector_updated_at)
            : r.change_reason || "",
        render: (r) => (
          <span className="vector-reason-text">
            {activeTab === "synced_vectors"
              ? formatDateTime(r.vector_updated_at)
              : r.change_reason || "—"}
          </span>
        ),
      },
    ],
    [activeTab]
  );

  return (
    <div className="vector-page">
      <div className="vector-topbar">
        <div className="vector-topbar__info">
          <h2>
            <span>Quản lý Vector Embedding AI (RAG)</span>
            {overview && (
              <span
                className={`status-tag tone-${
                  overview.pgvector_available ? "success" : "warning"
                }`}
              >
                {overview.pgvector_available
                  ? "PostgreSQL pgvector"
                  : "In-Memory Fallback"}
              </span>
            )}
          </h2>
          <p>
            Đồng bộ dữ liệu sản phẩm lên Vector DB phục vụ Chatbot tư vấn; quản lý
            sản phẩm mới cập nhật và dọn vector của sản phẩm ngừng bán.
          </p>
        </div>

        <div className="vector-topbar__actions">
          <Button
            variant="outline"
            size="sm"
            loading={loading}
            disabled={Boolean(busyAction)}
            onClick={() => fetchOverview()}
          >
            Làm mới
          </Button>
          <Button
            variant="dark"
            size="sm"
            loading={busyAction === "rebuild"}
            disabled={loading || Boolean(busyAction) || Boolean(loadError)}
            onClick={handleRebuildAll}
          >
            Tạo lại toàn bộ
          </Button>
        </div>
      </div>

      {loadError && (
        <div className="vector-error-banner">
          <span>{loadError}</span>
          <Button size="sm" variant="outline" onClick={() => fetchOverview()}>
            Thử lại
          </Button>
        </div>
      )}

      <div className="vector-kpi-strip">
        <div className="vector-kpi-card">
          <span className="vector-kpi-card__label">Tổng Vector trong DB</span>
          <span className="vector-kpi-card__value">{summary.total_vectors}</span>
        </div>
        <div className="vector-kpi-card vector-kpi-card--info">
          <span className="vector-kpi-card__label">Sản phẩm mới</span>
          <span className="vector-kpi-card__value">{summary.new_count}</span>
        </div>
        <div className="vector-kpi-card vector-kpi-card--warning">
          <span className="vector-kpi-card__label">Mới cập nhật</span>
          <span className="vector-kpi-card__value">{summary.outdated_count}</span>
        </div>
        <div className="vector-kpi-card vector-kpi-card--danger">
          <span className="vector-kpi-card__label">Ngừng bán cần xóa</span>
          <span className="vector-kpi-card__value">
            {summary.inactive_vectors_count}
          </span>
        </div>
        <div className="vector-kpi-card vector-kpi-card--success">
          <span className="vector-kpi-card__label">Đã đồng bộ</span>
          <span className="vector-kpi-card__value">{summary.synced_count}</span>
        </div>
      </div>

      <div className="vector-tabs-row">
        <div className="vector-section-switch">
          <button
            type="button"
            className={`vector-sec-btn ${
              activeTab === "pending_upsert" ? "is-active" : ""
            }`}
            onClick={() => handleSwitchTab("pending_upsert")}
          >
            Mới / Cần cập nhật ({pendingUpsert.length})
          </button>
          <button
            type="button"
            className={`vector-sec-btn ${
              activeTab === "inactive_vectors" ? "is-active" : ""
            }`}
            onClick={() => handleSwitchTab("inactive_vectors")}
          >
            Sản phẩm ngừng bán ({inactiveVectors.length})
          </button>
          <button
            type="button"
            className={`vector-sec-btn ${
              activeTab === "synced_vectors" ? "is-active" : ""
            }`}
            onClick={() => handleSwitchTab("synced_vectors")}
          >
            Đã đồng bộ ({syncedVectors.length})
          </button>
        </div>

        <div className="vector-batch-actions">
          {activeTab === "pending_upsert" && (
            <>
              <Button
                variant="primary"
                size="sm"
                loading={busyAction === "upsert"}
                disabled={
                  selectedIds.length === 0 || Boolean(busyAction) || loading
                }
                onClick={() => handleUpsertIds(selectedIds)}
              >
                Thêm / Cập nhật đã chọn ({selectedIds.length})
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  pendingUpsert.length === 0 || Boolean(busyAction) || loading
                }
                onClick={() =>
                  handleUpsertIds(pendingUpsert.map((item) => item.product_id))
                }
              >
                Đồng bộ tất cả ({pendingUpsert.length})
              </Button>
            </>
          )}

          {activeTab === "inactive_vectors" && (
            <>
              <Button
                variant="danger"
                size="sm"
                loading={busyAction === "delete"}
                disabled={
                  selectedIds.length === 0 || Boolean(busyAction) || loading
                }
                onClick={() => handleDeleteIds(selectedIds)}
              >
                Xóa vector đã chọn ({selectedIds.length})
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={
                  inactiveVectors.length === 0 || Boolean(busyAction) || loading
                }
                onClick={() =>
                  handleDeleteIds(
                    inactiveVectors.map((item) => item.product_id)
                  )
                }
              >
                Xóa tất cả ngừng bán ({inactiveVectors.length})
              </Button>
            </>
          )}

          {activeTab === "synced_vectors" && (
            <Button
              variant="outline"
              size="sm"
              loading={busyAction === "upsert"}
              disabled={
                selectedIds.length === 0 || Boolean(busyAction) || loading
              }
              onClick={() => handleUpsertIds(selectedIds)}
            >
              Nhúng lại đã chọn ({selectedIds.length})
            </Button>
          )}
        </div>
      </div>

      <FilterBar
        searchLabel="Tìm theo Tên sản phẩm, Mã SP, Hãng, Danh mục"
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        statusLabel={statusFilterOptions.length > 0 ? "Phân loại" : undefined}
        statusOptions={statusFilterOptions}
        statusValue={statusFilter}
        onStatusChange={setStatusFilter}
        onClearAll={() => {
          setSearchQuery("");
          setStatusFilter("");
        }}
      />

      {loading && !overview ? (
        <div className="vector-loading-box">
          Đang đối chiếu danh mục sản phẩm với Vector DB...
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={filteredList}
          rowKey="product_id"
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onExportCsv={() =>
            exportRowsToCsv(`ptech_vectors_${activeTab}`, columns, filteredList)
          }
          emptyText={
            activeTab === "pending_upsert"
              ? "Tất cả sản phẩm đang bán đã được đồng bộ vector mới nhất."
              : activeTab === "inactive_vectors"
              ? "Không có vector dư thừa nào thuộc sản phẩm ngừng bán."
              : "Chưa có sản phẩm nào trong Vector DB."
          }
        />
      )}
    </div>
  );
}

export default VectorManagement;
