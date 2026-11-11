export const getInitials = (fullName = "") => {
  const words = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "AD";

  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
};

export const getGivenName = (fullName = "") =>
  String(fullName || "").trim().split(/\s+/).pop() || "Admin";

export const getUserDisplayName = (user) => {
  if (!user) return "Quản trị viên Ptech";
  return user.fullName || user.username || user.email || "Quản trị viên";
};

export const getUserInitials = (user) => {
  return getInitials(getUserDisplayName(user));
};

export const getUserRoleLabel = (user) => {
  if (!user?.roles || !Array.isArray(user.roles) || user.roles.length === 0) {
    return "Quản trị hệ thống";
  }
  const names = user.roles.map((r) => r.name || r).join(", ");
  return names;
};
