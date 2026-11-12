import React, { useState, useMemo } from "react";
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconCopy,
  IconEye,
  IconExport,
} from "../Icons/Icons";
import "./DataTable.css";

/**
 * Thanh công cụ + Bảng dữ liệu + Phân trang trên/dưới.
 */
function DataTable({
  columns = [],
  rows = [],
  rowKey = "id",
  selectedIds = [],
  onSelectionChange,
  activeRowId = null,
  onRowClick,
  onAdd,
  onEditSelected,
  onDeleteSelected,
  onDuplicateSelected,
  onViewSelected,
  onExportCsv,
  extraToolbarActions = null,
  emptyText = "Không có bản ghi nào phù hợp.",
  defaultPageSize = 10,
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc"); // "asc" | "desc"
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return rows;

    return [...rows].sort((a, b) => {
      const va = col.sortValue ? col.sortValue(a) : a[sortKey];
      const vb = col.sortValue ? col.sortValue(b) : b[sortKey];
      if (va === vb) return 0;
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      if (typeof va === "number" && typeof vb === "number") {
        return sortDir === "asc" ? va - vb : vb - va;
      }
      return sortDir === "asc"
        ? String(va).localeCompare(String(vb), "vi")
        : String(vb).localeCompare(String(va), "vi");
    });
  }, [rows, columns, sortKey, sortDir]);

  const totalItems = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(totalItems, safePage * pageSize);

  const pagedRows = useMemo(
    () => sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sortedRows, safePage, pageSize]
  );

  const allPageSelected =
    pagedRows.length > 0 &&
    pagedRows.every((r) => selectedIds.includes(r[rowKey]));

  const handleToggleAll = () => {
    if (!onSelectionChange) return;
    if (allPageSelected) {
      const pageIds = new Set(pagedRows.map((r) => r[rowKey]));
      onSelectionChange(selectedIds.filter((id) => !pageIds.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...pagedRows.map((r) => r[rowKey]),
      ]);
      onSelectionChange(Array.from(merged));
    }
  };

  const handleToggleRow = (id) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((x) => x !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const handleSortClick = (col) => {
    if (col.sortable === false) return;
    if (sortKey === col.key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(col.key);
      setSortDir("asc");
    }
  };

  const renderPagination = () => (
    <div className="dt-pager">
      <span className="dt-pager__count">
        {startIndex}-{endIndex} of {totalItems} items
      </span>
      <div className="dt-pager__arrows">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          title="Trang trước"
        >
          ‹
        </button>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          title="Trang tiếp"
        >
          ›
        </button>
      </div>
      <select
        className="dt-pager__size"
        value={pageSize}
        onChange={(e) => {
          setPageSize(Number(e.target.value));
          setPage(1);
        }}
      >
        <option value={10}>10/page</option>
        <option value={20}>20/page</option>
        <option value={50}>50/page</option>
      </select>
    </div>
  );

  return (
    <div className="dt-wrap">
      {/* Thanh công cụ + Phân trang trên */}
      <div className="dt-toolbar">
        <div className="dt-tools">
          {onAdd && (
            <button
              type="button"
              className="dt-tool-btn"
              onClick={onAdd}
              data-tooltip="Create New"
            >
              <IconPlus size={13} />
            </button>
          )}
          {onEditSelected && (
            <button
              type="button"
              className={`dt-tool-btn ${
                selectedIds.length === 1 ? "is-active" : ""
              }`}
              disabled={selectedIds.length === 0}
              onClick={onEditSelected}
              data-tooltip="Edit"
            >
              <IconEdit size={13} />
            </button>
          )}
          {onDeleteSelected && (
            <button
              type="button"
              className={`dt-tool-btn ${
                selectedIds.length > 0 ? "is-active" : ""
              }`}
              disabled={selectedIds.length === 0}
              onClick={onDeleteSelected}
              data-tooltip="Delete"
            >
              <IconTrash size={13} />
            </button>
          )}
          {onDuplicateSelected && (
            <button
              type="button"
              className="dt-tool-btn"
              disabled={selectedIds.length === 0}
              onClick={onDuplicateSelected}
              data-tooltip="Duplicate"
            >
              <IconCopy size={13} />
            </button>
          )}
          {onViewSelected && (
            <button
              type="button"
              className="dt-tool-btn"
              disabled={selectedIds.length === 0}
              onClick={onViewSelected}
              data-tooltip="View Detail"
            >
              <IconEye size={13} />
            </button>
          )}
          {onExportCsv && (
            <button
              type="button"
              className="dt-tool-btn"
              onClick={onExportCsv}
              data-tooltip="Export CSV"
            >
              <IconExport size={13} />
            </button>
          )}
          {extraToolbarActions}
        </div>

        {renderPagination()}
      </div>

      {/* Bảng dữ liệu */}
      <div className="dt-scroll">
        <table className="dt-table">
          <thead>
            <tr>
              <th className="dt-th-check">
                <input
                  type="checkbox"
                  checked={allPageSelected}
                  onChange={handleToggleAll}
                  title="Chọn tất cả trang này"
                />
              </th>
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    style={{ width: col.width }}
                    onClick={() => handleSortClick(col)}
                    className={col.sortable !== false ? "is-sortable" : ""}
                  >
                    <div className="dt-th-inner">
                      <span>{col.title}</span>
                      {col.sortable !== false && (
                        <span
                          className={`dt-sort-icons ${
                            isSorted ? `is-${sortDir}` : ""
                          }`}
                        >
                          <i>▲</i>
                          <i>▼</i>
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {pagedRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="dt-empty">
                  {emptyText}
                </td>
              </tr>
            ) : (
              pagedRows.map((row) => {
                const id = row[rowKey];
                const isChecked = selectedIds.includes(id);
                const isActive = activeRowId === id;
                return (
                  <tr
                    key={id}
                    onClick={() => onRowClick?.(row)}
                    className={`${isChecked ? "is-selected" : ""} ${
                      isActive ? "is-focused" : ""
                    }`}
                  >
                    <td
                      className="dt-td-check"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleRow(id)}
                      />
                    </td>
                    {columns.map((col) => (
                      <td key={col.key} className={col.className || ""}>
                        {col.render ? col.render(row) : row[col.key] ?? "—"}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Phân trang dưới */}
      <div className="dt-footer">{renderPagination()}</div>
    </div>
  );
}

export default DataTable;
