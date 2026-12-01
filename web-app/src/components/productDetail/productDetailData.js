import { resolveProductImage } from "../category/categoryData";

export const formatVND = (amount) => {
  if (amount == null || Number.isNaN(Number(amount))) return "0đ";
  return `${Number(amount).toLocaleString("vi-VN")}đ`;
};

export const FALLBACK_PRODUCT = {
  id: "",
  name: "",
  subtitle: "",
  brandName: "Chính hãng",
  categoryName: "",
  description: "",
  breadcrumbs: [{ label: "Trang chủ", to: "/" }],
  price: 0,
  variants: [],
  attributeGroups: [],
  versions: [],
  colors: [],
  images: [],
  specifications: [],
};

export const INITIAL_QA = [
  {
    id: "qa-1",
    author: "Tiên Mini Cô",
    initial: "T",
    timeAgo: "1 tháng trước",
    question: "Có luôn chuột không, hoặc mua chuột sài như nào",
    replies: [
      {
        id: "rep-1",
        author: "Quản Trị Viên",
        isAdmin: true,
        timeAgo: "1 tháng trước",
        content:
          "Dạ xin chào chị Tiên\nsản phẩm không có chuột ạ\nmình có thể mua chuột bluetooth để dùng ạ",
      },
    ],
  },
];

const truncateText = (text, maxLen = 42) => {
  const clean = String(text || "").trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
};

export const buildProductView = (apiProduct) => {
  if (!apiProduct) {
    return FALLBACK_PRODUCT;
  }

  const variants = apiProduct.variants || [];
  const mainRealisticImg = resolveProductImage(apiProduct, 0);

  // Gom nhóm động tất cả thuộc tính từ variants (Phiên bản, Màu sắc, RAM, SSD, Kích thước...)
  const groupMap = new Map();

  variants.forEach((v) => {
    const rawPrice = Number(v.price) || 0;
    const rawDiscounted = Number(v.discountedPrice);
    const vPrice =
      rawDiscounted > 0 && rawDiscounted < rawPrice ? rawDiscounted : rawPrice;
    const validThumb =
      v.imageUrl && !v.imageUrl.includes("placehold.co")
        ? v.imageUrl
        : mainRealisticImg;

    (v.attributes || []).forEach((attr) => {
      const attrName = String(attr?.name || "").trim();
      const attrValue = String(attr?.value || "").trim();
      if (!attrName || !attrValue) return;

      const attrNameLower = attrName.toLowerCase();
      if (!groupMap.has(attrName)) {
        groupMap.set(attrName, {
          name: attrName,
          isColor: attrNameLower.includes("màu"),
          optionsMap: new Map(),
        });
      }

      const group = groupMap.get(attrName);
      if (!group.optionsMap.has(attrValue)) {
        group.optionsMap.set(attrValue, {
          id: attrValue,
          label: attrValue,
          name: attrValue,
          price: vPrice,
          thumb: validThumb,
        });
      }
    });
  });

  const attributeGroups = Array.from(groupMap.values()).map((g) => ({
    name: g.name,
    isColor: g.isColor,
    options: Array.from(g.optionsMap.values()),
  }));

  const versions =
    attributeGroups.find((g) => {
      const lower = g.name.toLowerCase();
      return lower.includes("phiên bản") || lower === "phien ban";
    })?.options || [];

  const colors = attributeGroups.find((g) => g.isColor)?.options || [];

  const apiImages = (apiProduct.images || [])
    .map((img, idx) => {
      const rawUrl = typeof img === "string" ? img : img?.url;
      if (!rawUrl) return null;
      return rawUrl.includes("placehold.co")
        ? resolveProductImage(apiProduct, idx)
        : rawUrl;
    })
    .filter(Boolean);

  const variantImages = variants
    .map((v) => String(v?.imageUrl || "").trim())
    .filter((url) => url && !url.includes("placehold.co"));

  const combinedImages = [];
  const seenImageUrls = new Set();
  [...apiImages, ...variantImages].forEach((url) => {
    if (!seenImageUrls.has(url)) {
      seenImageUrls.add(url);
      combinedImages.push(url);
    }
  });

  const images =
    combinedImages.length > 0
      ? combinedImages
      : [resolveProductImage(apiProduct, 0)];

  const specifications = (apiProduct.specifications || []).map((s) => ({
    name: s.name,
    value: s.value,
    groupName: s.groupName || "",
  }));

  const firstVariant = variants[0];
  const firstRawPrice = Number(firstVariant?.price) || 0;
  const firstDiscounted = Number(firstVariant?.discountedPrice);
  const defaultPrice =
    firstDiscounted > 0 && firstDiscounted < firstRawPrice
      ? firstDiscounted
      : firstRawPrice || Number(apiProduct.price) || 0;

  const brandName = apiProduct.brand?.name || "Chính hãng";
  const categoryName = apiProduct.category?.name || "";

  const specHighlights = specifications
    .slice(0, 2)
    .map((s) => {
      const firstLine = String(s.value || "").split("\n")[0];
      return truncateText(firstLine, 42);
    })
    .filter(Boolean);

  const subtitleParts = [
    apiProduct.brand?.name,
    categoryName,
    ...specHighlights,
  ].filter(Boolean);
  const subtitle = subtitleParts.join(" · ");

  const breadcrumbs = [{ label: "Trang chủ", to: "/" }];
  if (categoryName) {
    breadcrumbs.push({
      label: categoryName,
      to: apiProduct.category.slug
        ? `/category/${apiProduct.category.slug}`
        : null,
    });
  }
  if (apiProduct.brand?.name) {
    breadcrumbs.push({
      label: apiProduct.brand.name,
      to:
        apiProduct.category?.slug && apiProduct.brand?.slug
          ? `/category/${apiProduct.category.slug}/${apiProduct.brand.slug}`
          : null,
    });
  }
  if (apiProduct.name) {
    breadcrumbs.push({
      label: apiProduct.name,
      to: null,
    });
  }

  return {
    id: apiProduct.id,
    name: apiProduct.name,
    subtitle,
    brandName,
    categoryName,
    description: apiProduct.description || "",
    breadcrumbs,
    price: defaultPrice,
    variants,
    attributeGroups,
    versions,
    colors,
    images,
    specifications,
  };
};
