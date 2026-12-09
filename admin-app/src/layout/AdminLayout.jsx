import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import {
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import { fetchAllAdminData } from "../redux/slices/adminDataSlice";
import useAuth from "../hooks/useAuth";
import useOnlineStatus from "../hooks/useOnlineStatus";
import useMultiTabSync from "../hooks/useMultiTabSync";
import useNotification from "../hooks/useNotification";
import useClickOutside from "../hooks/useClickOutside";
import Logo from "../components/common/Logo/Logo";
import UserAvatar from "../components/common/UserAvatar/UserAvatar";
import Toast from "../components/common/Toast/Toast";
import { IconGear, IconPrint, IconRefresh } from "../components/common/Icons/Icons";
import { getAllComments, getAllReviews } from "../services/moderationService";
import { getUserDisplayName } from "../utils/userDisplay";
import "./AdminLayout.css";

const SIDEBAR_GROUPS = [
  {
    id: "dashboard",
    title: "Dashboard",
    items: [{ label: "Tổng quan", to: "/", matchPath: "/" }],
  },
  {
    id: "catalog",
    title: "Catalog",
    items: [
      { label: "Sản phẩm & SKU", to: "/products", matchPath: "/products" },
      {
        label: "Danh mục",
        to: "/categories-brands?section=categories",
        matchPath: "/categories-brands",
        section: "categories",
      },
      {
        label: "Thương hiệu",
        to: "/categories-brands?section=brands",
        matchPath: "/categories-brands",
        section: "brands",
      },
      {
        label: "Vector",
        to: "/vector-sync",
        matchPath: "/vector-sync",
      },
    ],
  },
  {
    id: "inventory",
    title: "Procurement",
    items: [
      {
        label: "Phiếu nhập kho",
        to: "/stock-entries",
        matchPath: "/stock-entries",
      },
      {
        label: "Nhà cung cấp",
        to: "/categories-brands?section=suppliers",
        matchPath: "/categories-brands",
        section: "suppliers",
      },
    ],
  },
  {
    id: "sales",
    title: "Sales",
    items: [
      {
        label: "Đơn hàng",
        to: "/orders?section=orders",
        matchPath: "/orders",
        section: "orders",
      },
      {
        label: "Yêu cầu hoàn tiền",
        to: "/refund-requests",
        matchPath: "/refund-requests",
      },
      {
        label: "Voucher",
        to: "/orders?section=vouchers",
        matchPath: "/orders",
        section: "vouchers",
      },
      {
        label: "Khuyến mãi",
        to: "/orders?section=promotions",
        matchPath: "/orders",
        section: "promotions",
      },
    ],
  },
  {
    id: "engagement",
    title: "Engagement",
    items: [
      {
        label: "Đánh giá sản phẩm",
        to: "/reviews-comments?section=reviews",
        matchPath: "/reviews-comments",
        section: "reviews",
      },
      {
        label: "Bình luận & Hỏi đáp",
        to: "/reviews-comments?section=comments",
        matchPath: "/reviews-comments",
        section: "comments",
      },
    ],
  },
  {
    id: "access",
    title: "Users & Access",
    items: [
      {
        label: "Người dùng",
        to: "/users-roles?section=users",
        matchPath: "/users-roles",
        section: "users",
      },
      {
        label: "Vai trò (Roles)",
        to: "/users-roles?section=roles",
        matchPath: "/users-roles",
        section: "roles",
      },
      {
        label: "Quyền hạn (Permissions)",
        to: "/users-roles?section=permissions",
        matchPath: "/users-roles",
        section: "permissions",
      },
    ],
  },
];

function AdminLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, logoutUser } = useAuth();
  const isOnline = useOnlineStatus();
  const { open, type, message, hideNotification, showWarning, showSuccess } =
    useNotification();
  const { loading, syncing, orders, variants, refundRequests = [] } = useAppSelector(
    (state) => state.adminData
  );

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState({
    dashboard: true,
    catalog: true,
    inventory: true,
    sales: true,
    engagement: true,
    access: true,
  });
  const [gearOpen, setGearOpen] = useState(false);
  const [pendingModerationCount, setPendingModerationCount] = useState(0);
  const gearRef = useRef(null);

  const loadPendingModerationCount = useCallback(async () => {
    try {
      const [pendingRevs, pendingComs] = await Promise.all([
        getAllReviews("PENDING"),
        getAllComments("PENDING"),
      ]);
      setPendingModerationCount(
        (Array.isArray(pendingRevs) ? pendingRevs.length : 0) +
          (Array.isArray(pendingComs) ? pendingComs.length : 0)
      );
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    loadPendingModerationCount();
    const handleUpdated = () => loadPendingModerationCount();
    window.addEventListener("admin:moderation-updated", handleUpdated);
    return () =>
      window.removeEventListener("admin:moderation-updated", handleUpdated);
  }, [loadPendingModerationCount]);

  // State cho Tab Form (Mở thành tab mới khi Thêm/Sửa)
  const [formTab, setFormTab] = useState(null);
  // formTab: { title: "#Thêm sản phẩm", active: true } | null

  useClickOutside(gearRef, () => setGearOpen(false));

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
    setGearOpen(false);
    await Promise.all([
      dispatch(fetchAllAdminData()),
      loadPendingModerationCount(),
    ]);
    showSuccess("Đã đồng bộ dữ liệu mới nhất từ máy chủ.");
  };

  const handleLogout = async () => {
    setGearOpen(false);
    await logoutUser();
    navigate("/login", { replace: true });
  };

  const badgeCount = useMemo(() => {
    const pendingOrders = orders.filter((o) => o.status === "PENDING").length;
    const pendingRefunds = refundRequests.filter((r) => r.status === "PENDING").length;
    const lowStock = variants.filter((v) => Number(v.stock) <= 5).length;
    return pendingOrders + pendingRefunds + lowStock + pendingModerationCount;
  }, [orders, refundRequests, variants, pendingModerationCount]);

  // Xác định Breadcrumb & Main Tab theo đường dẫn hiện tại
  const pageMeta = useMemo(() => {
    const path = location.pathname;
    const sec = searchParams.get("section");

    if (path.startsWith("/products")) {
      return {
        groupId: "catalog",
        breadcrumb: "Catalog: Sản phẩm & Biến thể SKU",
        mainTabLabel: "#Sản phẩm(Main)",
      };
    }
    if (path.startsWith("/vector-sync")) {
      return {
        groupId: "catalog",
        breadcrumb: "Catalog: Quản lý Vector AI (RAG)",
        mainTabLabel: "#Vector AI(Main)",
      };
    }
    if (path.startsWith("/categories-brands")) {
      const label =
        sec === "brands"
          ? "Thương hiệu"
          : sec === "suppliers"
          ? "Nhà cung cấp"
          : "Danh mục";
      return {
        groupId: sec === "suppliers" ? "inventory" : "catalog",
        breadcrumb: `${
          sec === "suppliers" ? "Procurement" : "Catalog"
        }: ${label}`,
        mainTabLabel: `#${label}(Main)`,
      };
    }
    if (path.startsWith("/stock-entries")) {
      return {
        groupId: "inventory",
        breadcrumb: "Procurement: Phiếu nhập kho",
        mainTabLabel: "#Phiếu nhập(Main)",
      };
    }
    if (path.startsWith("/refund-requests")) {
      return {
        groupId: "sales",
        breadcrumb: "Sales: Yêu cầu hoàn tiền",
        mainTabLabel: "#Hoàn tiền(Main)",
      };
    }
    if (path.startsWith("/reviews-comments")) {
      const label = sec === "comments" ? "Bình luận & Hỏi đáp" : "Đánh giá sản phẩm";
      return {
        groupId: "engagement",
        breadcrumb: `Engagement: ${label}`,
        mainTabLabel: `#${label}(Main)`,
      };
    }
    if (path.startsWith("/users-roles")) {
      const label =
        sec === "roles"
          ? "Vai trò (Roles)"
          : sec === "permissions"
          ? "Quyền hạn (Permissions)"
          : "Người dùng";
      return {
        groupId: "access",
        breadcrumb: `Users & Access: ${label}`,
        mainTabLabel: `#${label}(Main)`,
      };
    }
    if (path.startsWith("/orders")) {
      const label =
        sec === "vouchers"
          ? "Voucher"
          : sec === "promotions"
          ? "Khuyến mãi"
          : "Đơn hàng";
      return {
        groupId: "sales",
        breadcrumb: `Sales: ${label}`,
        mainTabLabel: `#${label}(Main)`,
      };
    }
    return {
      groupId: "dashboard",
      breadcrumb: "Dashboard: Tổng quan vận hành",
      mainTabLabel: "#Tổng quan(Main)",
    };
  }, [location.pathname, searchParams]);

  // Helper được truyền xuống các trang con qua Outlet context để mở/đóng Tab Thêm/Sửa
  const openFormTab = useCallback((title) => {
    setFormTab({ title, isActive: true });
  }, []);

  const switchToMainTab = useCallback(() => {
    setFormTab((prev) => (prev ? { ...prev, isActive: false } : null));
  }, []);

  const switchToFormTab = useCallback(() => {
    setFormTab((prev) => (prev ? { ...prev, isActive: true } : null));
  }, []);

  const closeFormTab = useCallback(() => {
    setFormTab(null);
    if (searchParams.get("mode")) {
      const next = new URLSearchParams(searchParams);
      next.delete("mode");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const outletContext = useMemo(
    () => ({
      formTab,
      isFormTabActive: Boolean(formTab?.isActive),
      openFormTab,
      switchToMainTab,
      switchToFormTab,
      closeFormTab,
    }),
    [
      formTab,
      openFormTab,
      switchToMainTab,
      switchToFormTab,
      closeFormTab,
    ]
  );

  const isSidebarItemActive = (item) => {
    if (item.matchPath === "/") return location.pathname === "/";
    if (!location.pathname.startsWith(item.matchPath)) return false;
    if (item.section) {
      const currentSec =
        searchParams.get("section") ||
        (item.matchPath === "/categories-brands"
          ? "categories"
          : item.matchPath === "/reviews-comments"
          ? "reviews"
          : item.matchPath === "/users-roles"
          ? "users"
          : "orders");
      return currentSec === item.section;
    }
    return true;
  };

  return (
    <div className="adm-root">
      <Toast
        open={open}
        type={type}
        message={message}
        onClose={hideNotification}
      />

      {/* ① Thanh Header tối trên cùng (#2b2b2b) */}
      <header className="adm-header">
        <div className="adm-header__left">
          <Logo to="/" variant="light" />
          {!isOnline && (
            <span className="adm-offline-tag">
              Ngoại tuyến (Đang lưu nháp tự động)
            </span>
          )}
        </div>

        <div className="adm-header__right">
          <button
            type="button"
            className="adm-header__sync"
            onClick={handleManualSync}
            disabled={loading || syncing}
            title="Làm mới dữ liệu từ máy chủ"
          >
            <IconRefresh
              size={13}
              className={loading || syncing ? "is-spinning" : ""}
            />
          </button>

          <div className="adm-header__user">
            <UserAvatar user={user} size="sm" />
            <span className="adm-header__username">
              {getUserDisplayName(user)}
            </span>
          </div>

          <span
            className="adm-header__badge"
            title="Tổng số đơn chờ xử lý + hoàn tiền chờ duyệt + đánh giá/bình luận chờ duyệt + SKU sắp hết hàng"
          >
            {badgeCount}
          </span>

          <div className="adm-header__gear-wrap" ref={gearRef}>
            <button
              type="button"
              className={`adm-header__gear-btn ${gearOpen ? "is-open" : ""}`}
              onClick={() => setGearOpen((prev) => !prev)}
              aria-label="Tùy chọn tài khoản"
            >
              <IconGear size={15} />
            </button>

            {gearOpen && (
              <div className="adm-gear-dropdown">
                <span className="adm-gear-dropdown__caret" />
                <button type="button" onClick={handleManualSync}>
                  My Preferences (Đồng bộ)
                </button>
                <button type="button" onClick={handleLogout}>
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ② Thanh Tab làm việc: Tab chính + Tab Thêm/Sửa mở mới khi thao tác */}
      <div className="adm-tabs">
        <button
          type="button"
          className={`adm-tab ${!formTab?.isActive ? "is-active" : ""}`}
          onClick={switchToMainTab}
        >
          <span>{pageMeta.mainTabLabel}</span>
        </button>

        {formTab && (
          <div
            className={`adm-tab adm-tab--closable ${
              formTab.isActive ? "is-active" : ""
            }`}
            onClick={switchToFormTab}
          >
            <span>{formTab.title}</span>
            <button
              type="button"
              className="adm-tab__close"
              title="Đóng tab này"
              onClick={(e) => {
                e.stopPropagation();
                closeFormTab();
              }}
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* ③ Thanh Breadcrumb + nút In */}
      <div className="adm-breadcrumb">
        <span>
          {pageMeta.breadcrumb}
          {formTab?.isActive ? ` › ${formTab.title.replace(/^#/, "")}` : ""}
        </span>
        <button
          type="button"
          className="adm-print-btn"
          onClick={() => window.print()}
          title="In trang này"
        >
          <IconPrint size={15} />
        </button>
      </div>

      {/* ④ Khung làm việc: Sidebar trái + Nội dung chính */}
      <div className="adm-body">
        <aside
          className={`adm-side ${sidebarCollapsed ? "is-collapsed" : ""}`}
          aria-label="Menu điều hướng"
        >
          {!sidebarCollapsed && (
            <div className="adm-side__groups">
              {SIDEBAR_GROUPS.map((group) => {
                const isGroupOpen = openGroups[group.id];
                const isGroupActive = pageMeta.groupId === group.id;
                return (
                  <div
                    key={group.id}
                    className={`adm-side-group ${
                      isGroupActive ? "is-active-group" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="adm-side-group__title"
                      onClick={() =>
                        setOpenGroups((prev) => ({
                          ...prev,
                          [group.id]: !prev[group.id],
                        }))
                      }
                    >
                      {group.title}
                    </button>

                    {isGroupOpen && (
                      <ul className="adm-side-group__list">
                        {group.items.map((item) => {
                          const active = isSidebarItemActive(item);
                          return (
                            <li key={item.to}>
                              <button
                                type="button"
                                className={`adm-side-link ${
                                  active ? "is-active" : ""
                                }`}
                                onClick={() => {
                                  setFormTab(null);
                                  navigate(item.to);
                                }}
                              >
                                {item.label}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            className="adm-side-toggle"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            title={sidebarCollapsed ? "Mở rộng menu trái" : "Thu gọn menu trái"}
          >
            {sidebarCollapsed ? "›" : "‹"}
          </button>
        </aside>

        <main className="adm-workspace">
          <div className="adm-sheet">
            <Outlet context={outletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
