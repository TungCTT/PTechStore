import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { resolveProductImage } from "../../components/category/categoryData";
import {
  addCartItem,
  clearMyCart,
  getMyCart,
  removeCartItem,
  updateCartItemQuantity,
} from "../../services/cartService";
import { getToken } from "../../services/localStorageService";

const GUEST_CART_KEY = "ptech_guest_cart_v1";
const CART_META_KEY = "ptech_cart_meta_v1";

const loadJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const saveJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
};

const enrichServerCartItems = (serverItems = []) => {
  const metaMap = loadJson(CART_META_KEY, {});
  return serverItems.map((item, idx) => {
    const meta = metaMap[item.variantId] || {};
    const rawImg = item.imageUrl || meta.imageUrl || "";
    const realisticImg =
      rawImg && !rawImg.includes("placehold.co")
        ? rawImg
        : meta.imageUrl && !meta.imageUrl.includes("placehold.co")
          ? meta.imageUrl
          : resolveProductImage({ name: item.productName }, idx);

    const unitPrice = Number(item.unitPrice) || Number(meta.unitPrice) || 0;
    const rawOriginal = Number(item.originalPrice) || Number(meta.originalPrice) || 0;
    const originalPrice =
      rawOriginal > unitPrice
        ? rawOriginal
        : Math.round((unitPrice * 1.1) / 10000) * 10000;

    return {
      id: item.id || `item-${item.variantId}`,
      productId: item.productId || meta.productId,
      productName: item.productName || meta.productName || "Sản phẩm PTechStore",
      variantId: item.variantId,
      sku: item.sku || meta.sku || "",
      versionLabel: meta.versionLabel || "",
      colorName: meta.colorName || "",
      imageUrl: realisticImg,
      unitPrice,
      originalPrice,
      quantity: Number(item.quantity) || 1,
      availableStock: item.availableStock ?? 20,
      subtotal: unitPrice * (Number(item.quantity) || 1),
    };
  });
};

const computeTotalItems = (items = []) =>
  items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

const upsertLocalCartItem = (payload) => {
  const {
    productId,
    productName,
    variantId,
    sku,
    versionLabel,
    colorName,
    imageUrl,
    unitPrice,
    originalPrice,
    quantity = 1,
  } = payload;

  const metaMap = loadJson(CART_META_KEY, {});
  metaMap[variantId] = {
    productId,
    productName,
    sku,
    versionLabel,
    colorName,
    imageUrl,
    unitPrice,
    originalPrice,
  };
  saveJson(CART_META_KEY, metaMap);

  const guestItems = loadJson(GUEST_CART_KEY, []);
  const existingIdx = guestItems.findIndex(
    (it) => String(it.variantId) === String(variantId)
  );

  if (existingIdx >= 0) {
    const nextQty = (Number(guestItems[existingIdx].quantity) || 1) + Number(quantity);
    guestItems[existingIdx] = {
      ...guestItems[existingIdx],
      versionLabel: versionLabel || guestItems[existingIdx].versionLabel,
      colorName: colorName || guestItems[existingIdx].colorName,
      imageUrl: imageUrl || guestItems[existingIdx].imageUrl,
      unitPrice,
      originalPrice,
      quantity: nextQty,
      subtotal: unitPrice * nextQty,
    };
  } else {
    guestItems.unshift({
      id: `local-${variantId}`,
      productId,
      productName,
      variantId,
      sku: sku || "",
      versionLabel: versionLabel || "",
      colorName: colorName || "",
      imageUrl,
      unitPrice,
      originalPrice,
      quantity: Number(quantity) || 1,
      availableStock: 25,
      subtotal: unitPrice * (Number(quantity) || 1),
    });
  }

  saveJson(GUEST_CART_KEY, guestItems);
  return guestItems;
};

export const fetchCart = createAsyncThunk("cart/fetchCart", async () => {
  if (getToken()) {
    try {
      const serverCart = await getMyCart();
      const items = enrichServerCartItems(serverCart?.items || []);
      saveJson(GUEST_CART_KEY, items);
      return items;
    } catch {
      return loadJson(GUEST_CART_KEY, []);
    }
  }
  return loadJson(GUEST_CART_KEY, []);
});

export const addItemToCart = createAsyncThunk(
  "cart/addItemToCart",
  async (payload) => {
    const {
      product,
      variant,
      selectedVersion,
      selectedColor,
      price,
      quantity = 1,
    } = payload;

    const variantId =
      variant?.id ||
      `${product?.id || "prod"}-${selectedVersion || "std"}-${selectedColor || "std"}`;
    const unitPrice =
      Number(price) ||
      Number(variant?.discountedPrice) ||
      Number(variant?.price) ||
      Number(product?.price) ||
      0;
    const rawOrig = Number(variant?.price) || unitPrice;
    const originalPrice =
      rawOrig > unitPrice
        ? rawOrig
        : Math.round((unitPrice * 1.1) / 10000) * 10000;

    const rawImg =
      (variant?.imageUrl && !variant.imageUrl.includes("placehold.co")
        ? variant.imageUrl
        : null) ||
      product?.images?.[0] ||
      resolveProductImage(product, 0);

    const itemPayload = {
      productId: product?.id,
      productName: product?.name || "Sản phẩm PTechStore",
      variantId,
      sku: variant?.sku || "",
      versionLabel: selectedVersion || "",
      colorName: selectedColor || "",
      imageUrl: rawImg,
      unitPrice,
      originalPrice,
      quantity,
    };

    // Lưu metadata trước để khi đồng bộ từ server về vẫn hiển thị đủ Phiên bản & Màu sắc
    const localUpdated = upsertLocalCartItem(itemPayload);

    if (getToken() && variant?.id && !String(variant.id).startsWith("demo-")) {
      try {
        const serverCart = await addCartItem({
          variantId: variant.id,
          quantity,
        });
        const enriched = enrichServerCartItems(serverCart?.items || []);
        saveJson(GUEST_CART_KEY, enriched);
        return { items: enriched, addedVariantId: String(variant.id) };
      } catch {
        // Fallback dùng giỏ local nếu API lỗi
      }
    }

    return { items: localUpdated, addedVariantId: String(variantId) };
  }
);

export const updateCartItemQty = createAsyncThunk(
  "cart/updateCartItemQty",
  async ({ item, quantity }) => {
    const nextQty = Math.max(1, Number(quantity) || 1);

    const guestItems = loadJson(GUEST_CART_KEY, []).map((it) =>
      String(it.variantId) === String(item.variantId)
        ? {
            ...it,
            quantity: nextQty,
            subtotal: (Number(it.unitPrice) || 0) * nextQty,
          }
        : it
    );
    saveJson(GUEST_CART_KEY, guestItems);

    if (getToken() && item.id && !String(item.id).startsWith("local-")) {
      try {
        const serverCart = await updateCartItemQuantity(item.id, nextQty);
        const enriched = enrichServerCartItems(serverCart?.items || []);
        saveJson(GUEST_CART_KEY, enriched);
        return enriched;
      } catch {
        // Fallback local
      }
    }

    return guestItems;
  }
);

export const removeItemFromCart = createAsyncThunk(
  "cart/removeItemFromCart",
  async (item) => {
    const guestItems = loadJson(GUEST_CART_KEY, []).filter(
      (it) => String(it.variantId) !== String(item.variantId)
    );
    saveJson(GUEST_CART_KEY, guestItems);

    if (getToken() && item.id && !String(item.id).startsWith("local-")) {
      try {
        const serverCart = await removeCartItem(item.id);
        const enriched = enrichServerCartItems(serverCart?.items || []);
        saveJson(GUEST_CART_KEY, enriched);
        return enriched;
      } catch {
        // Fallback local
      }
    }

    return guestItems;
  }
);

export const clearAllCartItems = createAsyncThunk(
  "cart/clearAllCartItems",
  async () => {
    saveJson(GUEST_CART_KEY, []);
    if (getToken()) {
      try {
        await clearMyCart();
      } catch {
        // Ignore
      }
    }
    return [];
  }
);

const initialItems = loadJson(GUEST_CART_KEY, []);

const cartSlice = createSlice({
  name: "cart",
  initialState: {
    items: initialItems,
    totalItems: computeTotalItems(initialItems),
    loading: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.items = action.payload || [];
        state.totalItems = computeTotalItems(state.items);
      })
      .addCase(addItemToCart.fulfilled, (state, action) => {
        state.items = action.payload?.items || [];
        state.totalItems = computeTotalItems(state.items);
      })
      .addCase(updateCartItemQty.fulfilled, (state, action) => {
        state.items = action.payload || [];
        state.totalItems = computeTotalItems(state.items);
      })
      .addCase(removeItemFromCart.fulfilled, (state, action) => {
        state.items = action.payload || [];
        state.totalItems = computeTotalItems(state.items);
      })
      .addCase(clearAllCartItems.fulfilled, (state) => {
        state.items = [];
        state.totalItems = 0;
      });
  },
});

export default cartSlice.reducer;

