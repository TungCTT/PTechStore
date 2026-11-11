import React, { useState, useCallback } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import { fetchAllAdminData } from "../redux/slices/adminDataSlice";
import useAuth from "../hooks/useAuth";
import useOnlineStatus from "../hooks/useOnlineStatus";
import useMultiTabSync from "../hooks/useMultiTabSync";
import useNotification from "../hooks/useNotification";
import Logo from "../components/common/Logo/Logo";
import UserAvatar from "../components/common/UserAvatar/UserAvatar";
import Toast from "../components/common/Toast/Toast";
import {
  IconDashboard,
  IconBox,
  IconTags,
  IconTruck,
  IconShoppingBag,
  IconRefresh,
  IconMenu,
  IconClose,
} from "../components/common/Icons/Icons";
import { getUserDisplayName, getUserRoleLabel } from "../utils/userDisplay";
import "./AdminLayout.css";

const NAV_ITEMS = [
  {
    to: "/",
    label: "Tổng quan",
    sub: "Thống kê & Cảnh báo",
    icon: IconDashboard,
    end: true,
  },
  {
    to: "/products",
    label: "Sản phẩm & SKU",
    sub: "Biến thể, Thông số, Tồn kho",
    icon: IconBox,
  },
  {
    to: "/categories-brands",
    label: "Danh mục & Hãng",
    sub: "Danh mục, Thương hiệu, NCC",
    icon: IconTags,
  },
  {
    to: "/stock-entries",
    label: "Nhập kho",
    sub: "Phiếu nhập & Giá vốn",
    icon: IconTruck,
  },
  {
    to: "/orders",
    label: "Đơn hàng & KM",
    sub: "Đơn hàng, Voucher, Khuyến mãi",
    icon: IconShoppingBag,
  },
];

function AdminLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, logoutUser } = useAuth();
  const isOnline = useOnlineStatus();
  const { open, type, message, hideNotification, showWarning, showSuccess } =
    useNotification();
  const { loading, syncing, lastSyncedAt, products, orders } = useAppSelector(
    (state) => state.adminData
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleRemoteMutation = useCallback(
    (payload) => {
      dispatch(fetchAllAdminData({ silent: true }));
      if (payload?.summary) {
        showWarning(`Đồng bộ tự động: ${payload.summary}`);
      }
    },
    [dispatch, showWarning]
  );

  useMultiTabSync(handleRemoteMutation);

  const handleManualSync = async () => {
    await dispatch(fetchAllAdminData());
    showSuccess("Đã đồng bộ dữ liệu mới nhất từ máy chủ.");
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate("/login", { replace: true });
  };

  const pendingOrdersCount = orders.filter(
    (o) => o.status === "PENDING"
  ).length;

  return (
    <div className="admin-shell">
      <Toast
        open={open}
        type={type}
        message={message}
        onClose={hideNotification}
      />

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`admin-sidebar ${mobileMenuOpen ? "is-open" : ""}`}
        aria-label="Điều hướng quản trị"
      >
        <div className="admin-sidebar__top">
          <Logo to="/" variant="light" />
          <button
            type="button"
            className="admin-sidebar__close-btn"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Đóng menu"
          >
            <IconClose size={20} />
          </button>
        </div>

        <nav className="admin-sidebar__nav">
          {NAV_ITEMS.map((item) => {
            const IconComp = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? "is-active" : ""}`
                }
              >
                <span className="admin-nav-link__icon">
                  <IconComp size={19} />
                </span>
                <span className="admin-nav-link__text">
                  <span className="admin-nav-link__title">{item.label}</span>
                  <span className="admin-nav-link__sub">{item.sub}</span>
                </span>
                {item.to === "/orders" && pendingOrdersCount > 0 && (
                  <span className="admin-nav-link__badge">
                    {pendingOrdersCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar__footer">
          <div className="admin-sidebar__stats">
            <div>
              <span>Sản phẩm</span>
              <strong>{products.length}</strong>
            </div>
            <div>
              <span>Đơn chờ duyệt</span>
              <strong>{pendingOrdersCount}</strong>
            </div>
          </div>

          <div className="admin-sidebar__user">
            <UserAvatar user={user} size="md" />
            <div className="admin-sidebar__user-info">
              <strong>{getUserDisplayName(user)}</strong>
              <span>{getUserRoleLabel(user)}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="admin-sidebar__logout"
            >
              Thoát
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <button
              type="button"
              className="admin-topbar__menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu"
            >
              <IconMenu size={20} />
            </button>

            <div className="admin-topbar__status-group">
              <span
                className={`admin-net-pill ${
                  isOnline ? "is-online" : "is-offline"
                }`}
              >
                <span className="admin-net-pill__dot" />
                {isOnline
                  ? "Trực tuyến"
                  : "Mất mạng — Đang lưu nháp cục bộ"}
              </span>

              {lastSyncedAt && (
                <span className="admin-sync-time">
                  Cập nhật:{" "}
                  {new Date(lastSyncedAt).toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
              )}
            </div>
          </div>

          <div className="admin-topbar__right">
            <button
              type="button"
              className="admin-sync-btn"
              onClick={handleManualSync}
              disabled={loading || syncing}
              title="Đồng bộ dữ liệu mới nhất với máy chủ"
            >
              <IconRefresh
                size={15}
                className={loading || syncing ? "is-spinning" : ""}
              />
              <span>{loading || syncing ? "Đang đồng bộ..." : "Làm mới"}</span>
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>

        {/* Bottom Navigation Bar for Mobile / Phones */}
        <nav className="admin-mobile-bottom-nav" aria-label="Menu di động">
          {NAV_ITEMS.map((item) => {
            const IconComp = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin-bottom-nav-item ${isActive ? "is-active" : ""}`
                }
              >
                <IconComp size={18} />
                <span>{item.label.split(" ")[0]}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export default AdminLayout;
