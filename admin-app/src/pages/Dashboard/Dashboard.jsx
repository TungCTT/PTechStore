import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "../../redux/hooks";
import {
  formatCurrency,
  formatNumber,
  formatDateTime,
  getOrderStatusMeta,
} from "../../utils/formatters";
import DataTable from "../../components/common/DataTable/DataTable";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const {
    products,
    variants,
    categories,
    brands,
    suppliers,
    stockEntries,
    orders,
  } = useAppSelector((state) => state.adminData);

  const [selectedSkuIds, setSelectedSkuIds] = useState([]);

  const productMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [products]);

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== "CANCELLED");
    const totalRevenue = validOrders.reduce(
      (sum, o) => sum + (Number(o.totalAmount) || 0),
      0
    );
    const totalStockCost = stockEntries.reduce(
      (sum, entry) => sum + (Number(entry.totalCost) || 0),
      0
    );
    const pendingOrders = orders.filter((o) => o.status === "PENDING");
    const lowStockVariants = variants.filter((v) => Number(v.stock) <= 5);
    const outOfStockVariants = variants.filter((v) => Number(v.stock) <= 0);
    const totalInventoryUnits = variants.reduce(
      (sum, v) => sum + (Number(v.stock) || 0),
      0
    );

    return {
      totalRevenue,
      totalStockCost,
      pendingOrders,
      lowStockVariants,
      outOfStockVariants,
      totalInventoryUnits,
    };
  }, [orders, stockEntries, variants]);

  const lowStockColumns = useMemo(
    () => [
      {
        key: "sku",
        title: "SKU Code",
        sortValue: (r) => r.sku,
        render: (r) => (
          <button
            type="button"
            className="text-link"
            onClick={() => navigate(`/products?editId=${r.productId}`)}
          >
            {r.sku}
          </button>
        ),
      },
      {
        key: "productName",
        title: "Product Name",
        sortValue: (r) => productMap[r.productId]?.name || "",
        render: (r) => productMap[r.productId]?.name || "—",
      },
      {
        key: "category",
        title: "Category",
        sortValue: (r) => productMap[r.productId]?.category?.name || "",
        render: (r) => productMap[r.productId]?.category?.name || "—",
      },
      {
        key: "price",
        title: "Unit Price",
        sortValue: (r) => Number(r.price) || 0,
        render: (r) => formatCurrency(r.price),
      },
      {
        key: "stock",
        title: "In Stock",
        sortValue: (r) => Number(r.stock) || 0,
        render: (r) => (
          <span
            className={`status-tag ${
              Number(r.stock) <= 0 ? "tone-danger" : "tone-warning"
            }`}
          >
            {r.stock}
          </span>
        ),
      },
      {
        key: "action",
        title: "Quick Action",
        sortable: false,
        render: (r) => (
          <button
            type="button"
            className="text-link"
            onClick={() => navigate(`/stock-entries?skuId=${r.id}`)}
          >
            + Lập phiếu nhập
          </button>
        ),
      },
    ],
    [navigate, productMap]
  );

  return (
    <div className="dashboard-page">
      {/* Dải KPI tổng quan */}
      <div className="kpi-strip">
        <div className="kpi-cell">
          <span className="kpi-cell__label">DOANH THU ĐƠN HÀNG</span>
          <strong className="kpi-cell__value">
            {formatCurrency(stats.totalRevenue)}
          </strong>
          <span className="kpi-cell__sub">
            {orders.length} đơn ({stats.pendingOrders.length} chờ duyệt)
          </span>
        </div>

        <div className="kpi-cell">
          <span className="kpi-cell__label">TỔNG VỐN NHẬP KHO</span>
          <strong className="kpi-cell__value">
            {formatCurrency(stats.totalStockCost)}
          </strong>
          <span className="kpi-cell__sub">
            {stockEntries.length} phiếu nhập • {suppliers.length} nhà cung cấp
          </span>
        </div>

        <div className="kpi-cell">
          <span className="kpi-cell__label">DANH MỤC & TỒN KHO</span>
          <strong className="kpi-cell__value">
            {formatNumber(products.length)} SP / {formatNumber(variants.length)}{" "}
            SKU
          </strong>
          <span className="kpi-cell__sub">
            {categories.length} danh mục • {brands.length} hãng • Tồn:{" "}
            {formatNumber(stats.totalInventoryUnits)}
          </span>
        </div>

        <div className="kpi-cell kpi-cell--alert">
          <span className="kpi-cell__label">CẢNH BÁO TỒN KHO THẤP</span>
          <strong className="kpi-cell__value">
            {stats.lowStockVariants.length} SKU (≤ 5)
          </strong>
          <span className="kpi-cell__sub">
            Trong đó {stats.outOfStockVariants.length} SKU đã hết hàng (= 0)
          </span>
        </div>
      </div>

      {/* Bảng cảnh báo SKU sắp hết hàng */}
      <div className="dash-section">
        <div className="dash-section__head">
          <h2>Low Stock SKUs (Tồn kho ≤ 5 cần nhập hàng)</h2>
          <div className="dash-section__links">
            <button
              type="button"
              className="fp-btn fp-btn--search"
              onClick={() => navigate("/products?mode=create")}
            >
              + NEW PRODUCT / SKU
            </button>
            <button
              type="button"
              className="fp-btn fp-btn--cancel"
              onClick={() => navigate("/stock-entries?mode=create")}
            >
              + NEW STOCK ENTRY
            </button>
          </div>
        </div>

        <DataTable
          columns={lowStockColumns}
          rows={stats.lowStockVariants}
          selectedIds={selectedSkuIds}
          onSelectionChange={setSelectedSkuIds}
          onAdd={() => navigate("/products?mode=create")}
          onEditSelected={() => {
            const first = stats.lowStockVariants.find(
              (v) => v.id === selectedSkuIds[0]
            );
            if (first) navigate(`/products?editId=${first.productId}`);
          }}
          emptyText="Tất cả mã SKU đều có tồn kho an toàn (> 5)."
          defaultPageSize={10}
        />
      </div>

      {/* Bảng 2 cột: Đơn hàng mới nhất & Phiếu nhập kho gần đây */}
      <div className="dash-two-col">
        <div className="dash-section">
          <div className="dash-section__head">
            <h2>Recent Orders (Đơn hàng mới nhất)</h2>
            <button
              type="button"
              className="text-link"
              onClick={() => navigate("/orders")}
            >
              View All Orders →
            </button>
          </div>
          <div className="dt-scroll">
            <table className="dt-table">
              <thead>
                <tr>
                  <th>Order Code</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Created On</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 6).map((o) => {
                  const st = getOrderStatusMeta(o.status);
                  return (
                    <tr key={o.id}>
                      <td>
                        <button
                          type="button"
                          className="text-link"
                          onClick={() => navigate("/orders")}
                        >
                          #{o.orderCode}
                        </button>
                      </td>
                      <td>{o.recipientName}</td>
                      <td>{formatCurrency(o.totalAmount)}</td>
                      <td>
                        <span className={`status-tag tone-${st.tone}`}>
                          {st.label}
                        </span>
                      </td>
                      <td>{formatDateTime(o.createdAt || o.orderDate)}</td>
                    </tr>
                  );
                })}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="dt-empty">
                      Chưa có đơn hàng nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dash-section">
          <div className="dash-section__head">
            <h2>Recent Stock Entries (Phiếu nhập gần đây)</h2>
            <button
              type="button"
              className="text-link"
              onClick={() => navigate("/stock-entries")}
            >
              View All Stock Entries →
            </button>
          </div>
          <div className="dt-scroll">
            <table className="dt-table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Entry Date</th>
                  <th>SKUs</th>
                  <th>Total Cost</th>
                  <th>Created By</th>
                </tr>
              </thead>
              <tbody>
                {stockEntries.slice(0, 6).map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => navigate("/stock-entries")}
                      >
                        {entry.supplier?.name ||
                          entry.supplierName ||
                          "Nhà cung cấp"}
                      </button>
                    </td>
                    <td>{formatDateTime(entry.entryDate)}</td>
                    <td>{entry.items?.length || 0}</td>
                    <td>{formatCurrency(entry.totalCost)}</td>
                    <td>{entry.adminFullName || entry.adminName || "Admin"}</td>
                  </tr>
                ))}
                {stockEntries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="dt-empty">
                      Chưa có phiếu nhập kho nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
