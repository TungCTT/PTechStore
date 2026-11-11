// Chuẩn hóa tiếng Việt không dấu để tìm kiếm nhanh & sinh slug tự động
export const removeVietnameseTones = (str = "") =>
  String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");

export const normalizeSearchText = (str = "") =>
  removeVietnameseTones(str).toLowerCase().trim();

export const slugify = (text = "") =>
  removeVietnameseTones(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Tự động gợi ý mã SKU chuẩn từ Thương hiệu + Tên sản phẩm + Hậu tố
export const suggestSku = (brandName = "", productName = "", suffix = "01") => {
  const cleanBrand = removeVietnameseTones(brandName)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 4);
  const words = removeVietnameseTones(productName)
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const codePart = words
    .slice(0, 3)
    .map((w) => w.slice(0, 3))
    .join("-");

  const cleanSuffix = removeVietnameseTones(suffix)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);

  const base = [cleanBrand, codePart, cleanSuffix || "01"]
    .filter(Boolean)
    .join("-");
  return base || `SKU-${Date.now().toString().slice(-4)}`;
};

// Kiểm tra khớp từ khóa không phân biệt hoa thường & dấu tiếng Việt
export const matchesSearch = (target = "", query = "") => {
  if (!query || !query.trim()) return true;
  return normalizeSearchText(target).includes(normalizeSearchText(query));
};
