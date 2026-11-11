import { normalizeSearchText } from "./slugify";

export const validateLogin = ({ username, email, password }) => {
  const errors = {};
  const identifier = (username || email || "").trim();
  if (!identifier) {
    errors.username = "Vui lòng nhập tài khoản hoặc email quản trị";
    errors.email = errors.username;
  }
  if (!password) {
    errors.password = "Vui lòng nhập mật khẩu";
  }
  return errors;
};

export const validateLoginForm = validateLogin;

export const validateCategoryForm = (values, existingCategories = [], editingId = null) => {
  const errors = {};
  const name = (values.name || "").trim();
  const slug = (values.slug || "").trim();

  if (!name) {
    errors.name = "Vui lòng nhập tên danh mục";
  } else {
    const dupName = existingCategories.find(
      (c) => c.id !== editingId && normalizeSearchText(c.name) === normalizeSearchText(name)
    );
    if (dupName) {
      errors.name = `Danh mục "${dupName.name}" đã tồn tại`;
    }
  }

  if (!slug) {
    errors.slug = "Vui lòng nhập đường dẫn tĩnh (slug)";
  } else {
    const dupSlug = existingCategories.find(
      (c) => c.id !== editingId && normalizeSearchText(c.slug) === normalizeSearchText(slug)
    );
    if (dupSlug) {
      errors.slug = `Slug "${dupSlug.slug}" đã tồn tại`;
    }
  }

  return errors;
};

export const validateBrandForm = (values, existingBrands = [], editingId = null) => {
  const errors = {};
  const name = (values.name || "").trim();
  const slug = (values.slug || "").trim();

  if (!name) {
    errors.name = "Vui lòng nhập tên thương hiệu";
  } else {
    const dupName = existingBrands.find(
      (b) => b.id !== editingId && normalizeSearchText(b.name) === normalizeSearchText(name)
    );
    if (dupName) {
      errors.name = `Thương hiệu "${dupName.name}" đã tồn tại`;
    }
  }

  if (!slug) {
    errors.slug = "Vui lòng nhập slug thương hiệu";
  } else {
    const dupSlug = existingBrands.find(
      (b) => b.id !== editingId && normalizeSearchText(b.slug) === normalizeSearchText(slug)
    );
    if (dupSlug) {
      errors.slug = `Slug "${dupSlug.slug}" đã tồn tại`;
    }
  }

  return errors;
};

export const validateSupplierForm = (values, existingSuppliers = [], editingId = null) => {
  const errors = {};
  const name = (values.name || "").trim();

  if (!name) {
    errors.name = "Vui lòng nhập tên nhà cung cấp";
  } else {
    const dup = existingSuppliers.find(
      (s) => s.id !== editingId && normalizeSearchText(s.name) === normalizeSearchText(name)
    );
    if (dup) {
      errors.name = `Nhà cung cấp "${dup.name}" đã tồn tại`;
    }
  }

  return errors;
};

export const validateProductForm = (values) => {
  const errors = {};
  if (!values.name || !values.name.trim()) {
    errors.name = "Vui lòng nhập tên sản phẩm";
  }
  if (!values.categoryId) {
    errors.categoryId = "Vui lòng chọn hoặc tạo nhanh danh mục";
  }
  if (!values.brandId) {
    errors.brandId = "Vui lòng chọn hoặc tạo nhanh thương hiệu";
  }
  return errors;
};

export const validateVariantForm = (values, existingVariants = [], editingVariantId = null) => {
  const errors = {};
  const sku = (values.sku || "").trim();

  if (!sku) {
    errors.sku = "Vui lòng nhập mã SKU";
  } else {
    const dupSku = existingVariants.find(
      (v) =>
        v.id !== editingVariantId &&
        normalizeSearchText(v.sku) === normalizeSearchText(sku)
    );
    if (dupSku) {
      errors.sku = "SKU đã tồn tại";
    }
  }

  if (values.price === "" || values.price === null || Number(values.price) < 0) {
    errors.price = "Giá bán phải lớn hơn hoặc bằng 0";
  }

  if (values.stock === "" || values.stock === null || Number(values.stock) < 0) {
    errors.stock = "Tồn kho không được âm";
  }

  return errors;
};

export const validateStockEntryForm = (values) => {
  const errors = {};
  if (!values.supplierId) {
    errors.supplierId = "Vui lòng chọn hoặc tạo nhanh nhà cung cấp";
  }

  const items = values.items || [];
  const validItems = items.filter((it) => it.variantId);
  if (validItems.length === 0) {
    errors.items = "Vui lòng chọn ít nhất 1 mặt hàng (SKU) để nhập kho";
  }

  items.forEach((it, idx) => {
    if (!it.variantId) {
      errors[`items.${idx}.variantId`] = "Chọn mã SKU";
    }
  });

  return errors;
};
