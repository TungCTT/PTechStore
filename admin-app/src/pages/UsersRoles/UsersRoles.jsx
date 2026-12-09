import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useNotification from "../../hooks/useNotification";
import userService from "../../services/userService";
import "./UsersRoles.css";

const STATUS_OPTIONS = ["ACTIVE", "INACTIVE", "BANNED"];
const STATUS_LABELS = {
  ACTIVE: "Đang hoạt động",
  INACTIVE: "Tạm ngưng",
  BANNED: "Bị khóa",
};

const EMPTY_USER_FORM = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  status: "ACTIVE",
  roleIds: [],
};

function UsersRoles() {
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isFormTabActive, openFormTab, closeFormTab } = useOutletContext();
  const { showSuccess, showError } = useNotification();

  const activeTab = searchParams.get("section") || "users";

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");

  // User Form (create / edit)
  const [formMode, setFormMode] = useState(null); // "user-create" | "user-edit" | "role-perms"
  const [editingUserId, setEditingUserId] = useState(null);
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [formErrors, setFormErrors] = useState({});

  // Role create + permission editor
  const [newRoleName, setNewRoleName] = useState("");
  const [newRolePermIds, setNewRolePermIds] = useState([]);
  const [editingRole, setEditingRole] = useState(null);
  const [editingRolePermIds, setEditingRolePermIds] = useState([]);

  // Permission create
  const [newPermName, setNewPermName] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersData, rolesData, permsData] = await Promise.all([
        userService.getUsers(),
        userService.getRoles(),
        userService.getPermissions(),
      ]);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setRoles(Array.isArray(rolesData) ? rolesData : []);
      setPermissions(Array.isArray(permsData) ? permsData : []);
    } catch (error) {
      showError(error?.message || "Không thể tải dữ liệu người dùng và phân quyền");
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSwitchSection = (sec) => {
    setFormMode(null);
    closeFormTab();
    setSearchParams({ section: sec });
  };

  // ==================== KPI & FILTERED USERS ====================
  const kpi = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === "ACTIVE").length;
    const admins = users.filter((u) =>
      (u.roles || []).some((r) => r.name === "ADMIN")
    ).length;
    const locked = users.filter(
      (u) => u.status === "INACTIVE" || u.status === "BANNED"
    ).length;
    return { total, active, admins, locked };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== "ALL" && u.status !== statusFilter) return false;
      if (
        roleFilter !== "ALL" &&
        !(u.roles || []).some((r) => r.id === roleFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (u.fullName || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q)
      );
    });
  }, [users, statusFilter, roleFilter, searchQuery]);

  // ==================== USER HANDLERS ====================
  const openCreateUser = () => {
    const defaultUserRole = roles.find((r) => r.name === "USER");
    setEditingUserId(null);
    setUserForm({
      ...EMPTY_USER_FORM,
      roleIds: defaultUserRole ? [defaultUserRole.id] : [],
    });
    setFormErrors({});
    setFormMode("user-create");
    openFormTab("#Tạo người dùng");
  };

  const openEditUser = (u) => {
    setEditingUserId(u.id);
    setUserForm({
      fullName: u.fullName || "",
      email: u.email || "",
      phone: u.phone || "",
      password: "",
      status: u.status || "ACTIVE",
      roleIds: (u.roles || []).map((r) => r.id),
    });
    setFormErrors({});
    setFormMode("user-edit");
    openFormTab(`#Sửa: ${u.fullName || u.email}`);
  };

  const toggleUserRole = (roleId) => {
    setUserForm((prev) => {
      const exists = prev.roleIds.includes(roleId);
      return {
        ...prev,
        roleIds: exists
          ? prev.roleIds.filter((id) => id !== roleId)
          : [...prev.roleIds, roleId],
      };
    });
  };

  const handleSaveUser = async (event) => {
    event.preventDefault();
    const errs = {};
    if (!userForm.fullName.trim()) errs.fullName = "Vui lòng nhập họ tên";
    if (formMode === "user-create") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userForm.email.trim())) {
        errs.email = "Email không hợp lệ";
      }
      if (!userForm.password || userForm.password.length < 8) {
        errs.password = "Mật khẩu phải có ít nhất 8 ký tự";
      }
    } else if (userForm.password && userForm.password.length < 8) {
      errs.password = "Mật khẩu mới phải có ít nhất 8 ký tự";
    }
    if (userForm.phone.trim() && !/^\d{9,11}$/.test(userForm.phone.trim())) {
      errs.phone = "Số điện thoại phải gồm 9–11 chữ số";
    }
    if (userForm.roleIds.length === 0) {
      errs.roleIds = "Vui lòng chọn ít nhất 1 vai trò";
    }

    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      if (formMode === "user-create") {
        const created = await userService.createUser({
          fullName: userForm.fullName.trim(),
          email: userForm.email.trim(),
          phone: userForm.phone.trim() || null,
          password: userForm.password,
        });
        // Assign selected roles & status if different from default
        if (created?.id) {
          await userService.updateUser(created.id, {
            status: userForm.status,
            roleIds: userForm.roleIds,
          });
        }
        showSuccess("Đã tạo tài khoản người dùng thành công");
      } else {
        const payload = {
          fullName: userForm.fullName.trim(),
          phone: userForm.phone.trim() || null,
          status: userForm.status,
          roleIds: userForm.roleIds,
        };
        if (userForm.password) {
          payload.password = userForm.password;
        }
        await userService.updateUser(editingUserId, payload);
        showSuccess("Đã cập nhật thông tin và phân quyền người dùng");
      }
      setFormMode(null);
      closeFormTab();
      await loadData();
    } catch (error) {
      showError(error?.message || "Không thể lưu thông tin người dùng");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (u) => {
    if (u.id === currentUser?.id) {
      showError("Không thể xóa tài khoản đang đăng nhập");
      return;
    }
    if (
      !window.confirm(
        `Bạn có chắc chắn muốn vô hiệu hóa tài khoản "${u.fullName || u.email}"? (Tài khoản sẽ chuyển sang Tạm ngưng để bảo toàn lịch sử đơn hàng và dữ liệu liên quan)`
      )
    ) {
      return;
    }
    try {
      await userService.deleteUser(u.id);
      showSuccess("Đã vô hiệu hóa tài khoản người dùng (Tạm ngưng)");
      await loadData();
    } catch (error) {
      showError(error?.message || "Không thể vô hiệu hóa người dùng");
    }
  };

  const handleActivateUser = async (u) => {
    if (
      !window.confirm(
        `Bạn có muốn kích hoạt lại tài khoản "${u.fullName || u.email}"?`
      )
    ) {
      return;
    }
    try {
      await userService.updateUser(u.id, { status: "ACTIVE" });
      showSuccess("Đã kích hoạt lại tài khoản người dùng");
      await loadData();
    } catch (error) {
      showError(error?.message || "Không thể kích hoạt lại người dùng");
    }
  };

  // ==================== ROLE HANDLERS ====================
  const handleCreateRole = async (event) => {
    event.preventDefault();
    const cleaned = newRoleName.trim().toUpperCase().replace(/\s+/g, "_");
    if (!cleaned) {
      showError("Vui lòng nhập tên vai trò (VD: STAFF, MANAGER)");
      return;
    }
    setSubmitting(true);
    try {
      await userService.createRole({
        name: cleaned,
        permissionIds: newRolePermIds,
      });
      setNewRoleName("");
      setNewRolePermIds([]);
      showSuccess(`Đã tạo vai trò ${cleaned}`);
      await loadData();
    } catch (error) {
      showError(error?.message || "Không thể tạo vai trò mới");
    } finally {
      setSubmitting(false);
    }
  };

  const openEditRolePermissions = (role) => {
    setEditingRole(role);
    setEditingRolePermIds((role.permissions || []).map((p) => p.id));
    setFormMode("role-perms");
    openFormTab(`#Quyền: ${role.name}`);
  };

  const handleSaveRolePermissions = async (event) => {
    event.preventDefault();
    if (!editingRole) return;
    const oldIds = new Set((editingRole.permissions || []).map((p) => p.id));
    const nextIds = new Set(editingRolePermIds);
    const toAdd = editingRolePermIds.filter((id) => !oldIds.has(id));
    const toRemove = [...oldIds].filter((id) => !nextIds.has(id));

    setSubmitting(true);
    try {
      if (toAdd.length > 0) {
        await userService.assignRolePermissions(editingRole.id, toAdd);
      }
      if (toRemove.length > 0) {
        await userService.removeRolePermissions(editingRole.id, toRemove);
      }
      showSuccess(`Đã cập nhật quyền hạn cho vai trò ${editingRole.name}`);
      setFormMode(null);
      setEditingRole(null);
      closeFormTab();
      await loadData();
    } catch (error) {
      showError(error?.message || "Không thể cập nhật quyền của vai trò");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRole = async (role) => {
    if (role.name === "ADMIN" || role.name === "USER") {
      showError("Không thể xóa vai trò hệ thống mặc định (ADMIN / USER)");
      return;
    }
    if (!window.confirm(`Bạn có chắc chắn muốn xóa vai trò "${role.name}"?`)) {
      return;
    }
    try {
      await userService.deleteRole(role.id);
      showSuccess(`Đã xóa vai trò ${role.name}`);
      await loadData();
    } catch (error) {
      showError(error?.message || "Không thể xóa vai trò");
    }
  };

  // ==================== PERMISSION HANDLERS ====================
  const handleCreatePermission = async (event) => {
    event.preventDefault();
    const cleaned = newPermName.trim().toUpperCase().replace(/\s+/g, "_");
    if (!cleaned) {
      showError("Vui lòng nhập tên quyền hạn (VD: MANAGE_ORDERS)");
      return;
    }
    setSubmitting(true);
    try {
      await userService.createPermission({ name: cleaned });
      setNewPermName("");
      showSuccess(`Đã tạo quyền ${cleaned}`);
      await loadData();
    } catch (error) {
      showError(error?.message || "Không thể tạo quyền mới");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePermission = async (perm) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa quyền "${perm.name}"?`)) {
      return;
    }
    try {
      await userService.deletePermission(perm.id);
      showSuccess(`Đã xóa quyền ${perm.name}`);
      await loadData();
    } catch (error) {
      showError(error?.message || "Không thể xóa quyền hạn");
    }
  };

  // ==================== FORM TAB VIEW ====================
  if (isFormTabActive && (formMode === "user-create" || formMode === "user-edit")) {
    return (
      <div className="ur-page">
        <form className="ur-card" onSubmit={handleSaveUser} noValidate>
          <h3>
            {formMode === "user-create"
              ? "Tạo tài khoản người dùng mới"
              : `Chỉnh sửa & phân quyền: ${userForm.email}`}
          </h3>

          <div className="ur-form-grid">
            <div className="ur-field">
              <label>Họ và tên *</label>
              <input
                className="ur-input"
                value={userForm.fullName}
                onChange={(e) =>
                  setUserForm((p) => ({ ...p, fullName: e.target.value }))
                }
                placeholder="Nguyễn Văn A"
              />
              {formErrors.fullName && (
                <span className="ur-field-error">{formErrors.fullName}</span>
              )}
            </div>

            <div className="ur-field">
              <label>Email *</label>
              <input
                className="ur-input"
                type="email"
                value={userForm.email}
                disabled={formMode === "user-edit"}
                onChange={(e) =>
                  setUserForm((p) => ({ ...p, email: e.target.value }))
                }
                placeholder="example@ptechstore.vn"
              />
              {formErrors.email && (
                <span className="ur-field-error">{formErrors.email}</span>
              )}
            </div>

            <div className="ur-field">
              <label>Số điện thoại</label>
              <input
                className="ur-input"
                value={userForm.phone}
                onChange={(e) =>
                  setUserForm((p) => ({ ...p, phone: e.target.value }))
                }
                placeholder="0912345678"
              />
              {formErrors.phone && (
                <span className="ur-field-error">{formErrors.phone}</span>
              )}
            </div>

            <div className="ur-field">
              <label>Trạng thái tài khoản</label>
              <select
                className="ur-select"
                value={userForm.status}
                onChange={(e) =>
                  setUserForm((p) => ({ ...p, status: e.target.value }))
                }
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {STATUS_LABELS[st]} ({st})
                  </option>
                ))}
              </select>
            </div>

            <div className="ur-field">
              <label>
                {formMode === "user-create"
                  ? "Mật khẩu * (tối thiểu 8 ký tự)"
                  : "Đặt lại mật khẩu mới (để trống nếu không đổi)"}
              </label>
              <input
                className="ur-input"
                type="password"
                value={userForm.password}
                onChange={(e) =>
                  setUserForm((p) => ({ ...p, password: e.target.value }))
                }
                placeholder="••••••••"
              />
              {formErrors.password && (
                <span className="ur-field-error">{formErrors.password}</span>
              )}
            </div>
          </div>

          <div className="ur-field">
            <label>Vai trò được gán (Roles) *</label>
            <div className="ur-checkbox-grid">
              {roles.map((r) => (
                <label key={r.id} className="ur-checkbox-item">
                  <input
                    type="checkbox"
                    checked={userForm.roleIds.includes(r.id)}
                    onChange={() => toggleUserRole(r.id)}
                  />
                  <span>
                    <strong>{r.name}</strong> ({(r.permissions || []).length} quyền)
                  </span>
                </label>
              ))}
            </div>
            {formErrors.roleIds && (
              <span className="ur-field-error">{formErrors.roleIds}</span>
            )}
          </div>

          <div className="ur-actions">
            <button
              type="submit"
              className="ur-btn ur-btn--primary"
              disabled={submitting}
            >
              {submitting ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
            <button
              type="button"
              className="ur-btn"
              onClick={() => {
                setFormMode(null);
                closeFormTab();
              }}
            >
              Hủy
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (isFormTabActive && formMode === "role-perms" && editingRole) {
    return (
      <div className="ur-page">
        <form className="ur-card" onSubmit={handleSaveRolePermissions}>
          <h3>Quản lý quyền hạn (Permissions) cho vai trò: {editingRole.name}</h3>
          <div className="ur-checkbox-grid">
            {permissions.length === 0 ? (
              <div className="ur-empty">
                Chưa có quyền hạn nào. Hãy tạo quyền ở tab Quyền hạn trước.
              </div>
            ) : (
              permissions.map((perm) => {
                const checked = editingRolePermIds.includes(perm.id);
                return (
                  <label key={perm.id} className="ur-checkbox-item">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setEditingRolePermIds((prev) =>
                          checked
                            ? prev.filter((id) => id !== perm.id)
                            : [...prev, perm.id]
                        )
                      }
                    />
                    <span>{perm.name}</span>
                  </label>
                );
              })
            )}
          </div>
          <div className="ur-actions">
            <button
              type="submit"
              className="ur-btn ur-btn--primary"
              disabled={submitting}
            >
              {submitting ? "Đang lưu..." : "Cập nhật quyền hạn"}
            </button>
            <button
              type="button"
              className="ur-btn"
              onClick={() => {
                setFormMode(null);
                setEditingRole(null);
                closeFormTab();
              }}
            >
              Hủy
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ==================== MAIN TAB VIEW ====================
  return (
    <div className="ur-page">
      <div className="ur-header-row">
        <div className="ur-subtabs">
          <button
            type="button"
            className={`ur-subtab ${activeTab === "users" ? "is-active" : ""}`}
            onClick={() => handleSwitchSection("users")}
          >
            Người dùng
            <span className="ur-count-pill">{users.length}</span>
          </button>
          <button
            type="button"
            className={`ur-subtab ${activeTab === "roles" ? "is-active" : ""}`}
            onClick={() => handleSwitchSection("roles")}
          >
            Vai trò (Roles)
            <span className="ur-count-pill">{roles.length}</span>
          </button>
          <button
            type="button"
            className={`ur-subtab ${
              activeTab === "permissions" ? "is-active" : ""
            }`}
            onClick={() => handleSwitchSection("permissions")}
          >
            Quyền hạn (Permissions)
            <span className="ur-count-pill">{permissions.length}</span>
          </button>
        </div>

        {activeTab === "users" && (
          <button
            type="button"
            className="ur-btn ur-btn--primary"
            onClick={openCreateUser}
          >
            + Tạo người dùng
          </button>
        )}
      </div>

      {/* TAB 1: USERS */}
      {activeTab === "users" && (
        <>
          <div className="ur-kpi-grid">
            <div className="ur-kpi-card">
              <span>Tổng người dùng</span>
              <strong>{kpi.total}</strong>
            </div>
            <div className="ur-kpi-card ur-kpi-card--active">
              <span>Đang hoạt động</span>
              <strong>{kpi.active}</strong>
            </div>
            <div className="ur-kpi-card ur-kpi-card--admin">
              <span>Quản trị viên (ADMIN)</span>
              <strong>{kpi.admins}</strong>
            </div>
            <div className="ur-kpi-card ur-kpi-card--locked">
              <span>Tạm ngưng / Bị khóa</span>
              <strong>{kpi.locked}</strong>
            </div>
          </div>

          <div className="ur-toolbar">
            <div className="ur-filter-group">
              {["ALL", ...STATUS_OPTIONS].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`ur-pill ${statusFilter === st ? "is-active" : ""}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === "ALL" ? "Tất cả" : STATUS_LABELS[st]}
                </button>
              ))}
              <select
                className="ur-select"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="ALL">Tất cả vai trò</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              className="ur-input ur-input--search"
              placeholder="Tìm theo tên, email, SĐT..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="ur-table-wrap">
            <table className="ur-table">
              <thead>
                <tr>
                  <th>Người dùng</th>
                  <th>Số điện thoại</th>
                  <th>Vai trò</th>
                  <th>Hạng / Điểm</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="ur-empty">
                      Đang tải danh sách người dùng...
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="ur-empty">
                      Không tìm thấy người dùng phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="ur-user-cell">
                        <strong>{u.fullName || "(Chưa cập nhật)"}</strong>
                        <small>{u.email}</small>
                      </td>
                      <td>{u.phone || "—"}</td>
                      <td>
                        <div className="ur-chip-list">
                          {(u.roles || []).map((r) => (
                            <span
                              key={r.id}
                              className={`ur-chip ${
                                r.name === "ADMIN" ? "ur-chip--admin" : ""
                              }`}
                            >
                              {r.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        {u.tierName ? (
                          <span>
                            <strong>{u.tierName}</strong> ({u.points ?? 0}đ)
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <span
                          className={`ur-status-badge ur-status-badge--${
                            u.status || "ACTIVE"
                          }`}
                        >
                          {STATUS_LABELS[u.status] || u.status || "ACTIVE"}
                        </span>
                      </td>
                      <td>
                        <div className="ur-actions">
                          <button
                            type="button"
                            className="ur-btn ur-btn--edit"
                            onClick={() => openEditUser(u)}
                          >
                            Sửa / Phân quyền
                          </button>
                          {u.status === "ACTIVE" ? (
                            <button
                              type="button"
                              className="ur-btn ur-btn--delete"
                              disabled={u.id === currentUser?.id}
                              onClick={() => handleDeleteUser(u)}
                            >
                              Vô hiệu hóa
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="ur-btn ur-btn--activate"
                              onClick={() => handleActivateUser(u)}
                            >
                              Mở lại
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 2: ROLES */}
      {activeTab === "roles" && (
        <>
          <form className="ur-card" onSubmit={handleCreateRole}>
            <h3>Tạo vai trò (Role) mới</h3>
            <div className="ur-inline-create" style={{ padding: 0, border: "none", background: "transparent" }}>
              <div className="ur-field">
                <label>Tên vai trò (VD: STAFF, WAREHOUSE_MANAGER)</label>
                <input
                  className="ur-input"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="Nhập tên vai trò..."
                />
              </div>
              <button
                type="submit"
                className="ur-btn ur-btn--primary"
                disabled={submitting}
              >
                + Tạo vai trò
              </button>
            </div>
            {permissions.length > 0 && (
              <div className="ur-field">
                <label>Gán sẵn quyền hạn (tùy chọn)</label>
                <div className="ur-checkbox-grid">
                  {permissions.map((perm) => {
                    const checked = newRolePermIds.includes(perm.id);
                    return (
                      <label key={perm.id} className="ur-checkbox-item">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewRolePermIds((prev) =>
                              checked
                                ? prev.filter((id) => id !== perm.id)
                                : [...prev, perm.id]
                            )
                          }
                        />
                        <span>{perm.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </form>

          <div className="ur-table-wrap">
            <table className="ur-table">
              <thead>
                <tr>
                  <th>Tên vai trò</th>
                  <th>Số tài khoản</th>
                  <th>Danh sách quyền hạn (Permissions)</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {roles.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="ur-empty">
                      Chưa có vai trò nào.
                    </td>
                  </tr>
                ) : (
                  roles.map((role) => {
                    const assignedUsersCount = users.filter((u) =>
                      (u.roles || []).some((r) => r.id === role.id)
                    ).length;
                    const isDefault =
                      role.name === "ADMIN" || role.name === "USER";
                    return (
                      <tr key={role.id}>
                        <td>
                          <span
                            className={`ur-chip ${
                              role.name === "ADMIN" ? "ur-chip--admin" : ""
                            }`}
                          >
                            {role.name}
                          </span>
                        </td>
                        <td>{assignedUsersCount}</td>
                        <td>
                          <div className="ur-chip-list">
                            {(role.permissions || []).length === 0 ? (
                              <span style={{ color: "#94a3b8", fontSize: 12 }}>
                                Chưa gán quyền nào
                              </span>
                            ) : (
                              role.permissions.map((p) => (
                                <span key={p.id} className="ur-chip ur-chip--perm">
                                  {p.name}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="ur-actions">
                            <button
                              type="button"
                              className="ur-btn ur-btn--edit"
                              onClick={() => openEditRolePermissions(role)}
                            >
                              Gán / Gỡ quyền
                            </button>
                            <button
                              type="button"
                              className="ur-btn ur-btn--delete"
                              disabled={isDefault}
                              title={
                                isDefault
                                  ? "Không thể xóa vai trò mặc định"
                                  : "Xóa vai trò"
                              }
                              onClick={() => handleDeleteRole(role)}
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* TAB 3: PERMISSIONS */}
      {activeTab === "permissions" && (
        <>
          <form className="ur-inline-create" onSubmit={handleCreatePermission}>
            <div className="ur-field">
              <label>Tên quyền hạn mới (VD: MANAGE_PRODUCTS, APPROVE_REFUND)</label>
              <input
                className="ur-input"
                value={newPermName}
                onChange={(e) => setNewPermName(e.target.value)}
                placeholder="Nhập mã quyền hạn..."
              />
            </div>
            <button
              type="submit"
              className="ur-btn ur-btn--primary"
              disabled={submitting}
            >
              + Tạo quyền hạn
            </button>
          </form>

          <div className="ur-table-wrap">
            <table className="ur-table">
              <thead>
                <tr>
                  <th>Mã quyền (Permission)</th>
                  <th>Đang áp dụng cho vai trò</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {permissions.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="ur-empty">
                      Chưa có quyền hạn nào được tạo.
                    </td>
                  </tr>
                ) : (
                  permissions.map((perm) => {
                    const usedByRoles = roles.filter((r) =>
                      (r.permissions || []).some((p) => p.id === perm.id)
                    );
                    return (
                      <tr key={perm.id}>
                        <td>
                          <span className="ur-chip ur-chip--perm">
                            {perm.name}
                          </span>
                        </td>
                        <td>
                          <div className="ur-chip-list">
                            {usedByRoles.length === 0 ? (
                              <span style={{ color: "#94a3b8", fontSize: 12 }}>
                                Chưa gán vào vai trò nào
                              </span>
                            ) : (
                              usedByRoles.map((r) => (
                                <span
                                  key={r.id}
                                  className={`ur-chip ${
                                    r.name === "ADMIN" ? "ur-chip--admin" : ""
                                  }`}
                                >
                                  {r.name}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="ur-btn ur-btn--delete"
                            onClick={() => handleDeletePermission(perm)}
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default UsersRoles;
