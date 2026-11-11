import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { useAppSelector } from "../../redux/hooks";
import { formatCurrency, formatNumber, formatDateTime } from "../../utils/formatters";
import Button from "../../components/common/Button/Button";
import {
  IconBox,
  IconTruck,
  IconShoppingBag,
  IconAlert,
  IconPlus,
} from "../../components/common/Icons/Icons";
import "./Dashboard.css";

function Dashboard() {
  const {
    products,
    variants,
    categories,
    brands,
    suppliers,
    stockEntries,
    orders,
  } = useAppSelector((state) => state.adminData);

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
    const lowStockVariants = variants.filter(
      (v) => Number(v.stock) <= 5
    );
    const outOfStockVariants = variants.filter(
      (v) => Number(v.stock) <= 0
    );
    const totalInventoryUnits = variants.reduce(
      (sum, v) => sum + (Number(v.stock) || 0),
      0
    );

    const statusBreakdown = {
      PENDING: orders.filter((o) => o.status === "PENDING").length,
      CONFIRMED: orders.filter((o) => o.status === "CONFIRMED").length,
      SHIPPING: orders.filter((o) => o.status === "SHIPPING").length,
      DELIVERED: orders.filter((o) => o.status === "DELIVERED").length,
      CANCELLED: orders.filter((o) => o.status === "CANCELLED").length,
    };

    return {
      totalRevenue,
      totalStockCost,
      pendingOrders,
      lowStockVariants,
      outOfStockVariants,
      totalInventoryUnits,
      statusBreakdown,
    };
  }, [orders, stockEntries, variants]);

  const productMap = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [products]);

  return (
    <div className="admin-dashboard">
      {/* Hero Banner + Quick 1-Click Actions */}
      <div className="dashboard-hero">
        <div>
          <span className="dashboard-hero__eyebrow">BẢNG ĐIỀU KHIỂN PTECH</span>
          <h1 className="dashboard-hero__title">
            Thống kê vận hành & kho hàng thời gian thực
          </h1>
          <p className="dashboard-hero__desc">
            Thao tác nhanh trên máy tính, máy tính bảng và điện thoại — tự động lưu nháp & chống trùng lặp SKU.
          </p>
        </div>
        <div className="dashboard-hero__actions">
          <Link to="/products?mode=create">
            <Button variant="primary">
              <IconPlus size={16} /> Thêm sản phẩm / SKU
            </Button>
          </Link>
          <Link to="/stock-entries?mode=create">
            <Button variant="dark">
              <IconTruck size={16} /> Tạo phiếu nhập kho
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="dashboard-kpi-grid">
        <div className="dashboard-kpi-card">
          <div className="dashboard-kpi-card__top">
            <span>Doanh thu đơn hàng</span>
            <span className="dashboard-kpi-icon is-blue">
              <IconShoppingBag size={18} />
            </span>
          </div>
          <strong className="dashboard-kpi-card__val">
            {formatCurrency(stats.totalRevenue)}
          </strong>
          <span className="dashboard-kpi-card__sub">
            {orders.length} đơn hàng ({stats.pendingOrders.length} chờ xử lý)
          </span>
        </div>

        <div className="dashboard-kpi-card">
          <div className="dashboard-kpi-card__top">
            <span>Tổng chi phí nhập kho</span>
            <span className="dashboard-kpi-icon is-dark">
              <IconTruck size={18} />
            </span>
          </div>
          <strong className="dashboard-kpi-card__val">
            {formatCurrency(stats.totalStockCost)}
          </strong>
          <span className="dashboard-kpi-card__sub">
            {stockEntries.length} phiếu nhập • {suppliers.length} nhà cung cấp
          </span>
        </div>

        <div className="dashboard-kpi-card">
          <div className="dashboard-kpi-card__top">
            <span>Danh mục & Sản phẩm</span>
            <span className="dashboard-kpi-icon is-green">
              <IconBox size={18} />
            </span>
          </div>
          <strong className="dashboard-kpi-card__val">
            {formatNumber(products.length)} SP / {formatNumber(variants.length)} SKU
          </strong>
          <span className="dashboard-kpi-card__sub">
            {categories.length} danh mục • {brands.length} thương hiệu • Tổng tồn:{" "}
            {formatNumber(stats.totalInventoryUnits)}
          </span>
        </div>

        <div className="dashboard-kpi-card">
          <div className="dashboard-kpi-card__top">
            <span>Cảnh báo sắp hết hàng</span>
            <span className="dashboard-kpi-icon is-amber">
              <IconAlert size={18} />
            </span>
          </div>
          <strong className="dashboard-kpi-card__val">
            {stats.lowStockVariants.length} SKU
          </strong>
          <span className="dashboard-kpi-card__sub">
            Trong đó {stats.outOfStockVariants.length} SKU đã hết hàng (Tồn = 0)
          </span>
        </div>
      </div>

      {/* Two Column Panels: Low Stock Alerts & Recent Stock Entries */}
      <div className="dashboard-panels">
        <section className="dashboard-panel">
          <div className="dashboard-panel__header">
            <div>
              <h2>SKU cần nhập thêm hàng (Tồn ≤ 5)</h2>
              <p>Bấm Nhập ngay để tạo phiếu nhập nhanh cho SKU tương ứng</p>
            </div>
            <Link to="/products?stock=low" className="dashboard-panel__link">
              Xem tất cả SKU →
            </Link>
          </div>

          {stats.lowStockVariants.length === 0 ? (
            <div className="dashboard-empty">
              Tất cả biến thể SKU đều có tồn kho an toàn (&gt; 5 sản phẩm).
            </div>
          ) : (
            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Mã SKU</th>
                    <th>Sản phẩm</th>
                    <th>Giá bán</th>
                    <th>Tồn kho</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.lowStockVariants.slice(0, 8).map((v) => {
                    const parent = productMap[v.productId];
                    return (
                      <tr key={v.id}>
                        <td>
                          <span className="sku-code-pill">{v.sku}</span>
                        </td>
                        <td>{parent?.name || "Sản phẩm Ptech"}</td>
                        <td>{formatCurrency(v.price)}</td>
                        <td>
                          <span
                            className={`stock-badge ${
                              Number(v.stock) <= 0 ? "is-danger" : "is-warning"
                            }`}
                          >
                            {v.stock}
                          </span>
                        </td>
                        <td>
                          <Link
                            to={`/stock-entries?skuId=${v.id}`}
                            className="table-action-link"
                          >
                            + Nhập kho
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="dashboard-panel__header">
            <div>
              <h2>Phiếu nhập kho gần đây</h2>
              <p>Lịch sử nhập hàng và cập nhật tồn kho tự động</p>
            </div>
            <Link to="/stock-entries" className="dashboard-panel__link">
              Quản lý phiếu nhập →
            </Link>
          </div>

          {stockEntries.length === 0 ? (
            <div className="dashboard-empty">Chưa có phiếu nhập kho nào.</div>
          ) : (
            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Nhà cung cấp</th>
                    <th>Ngày nhập</th>
                    <th>Số dòng SKU</th>
                    <th>Tổng tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {stockEntries.slice(0, 7).map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <strong>{entry.supplierName || "Nhà cung cấp"}</strong>
                      </td>
                      <td>{formatDateTime(entry.entryDate)}</td>
                      <td>{entry.items?.length || 0} mã SKU</td>
                      <td>
                        <strong>{formatCurrency(entry.totalCost)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Dashboard;
