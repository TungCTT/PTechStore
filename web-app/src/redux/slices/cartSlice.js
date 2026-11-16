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
import { logout } from "./authSlice";

const CART_META_KEY = "ptech_cart_meta_v1";
const CART_SELECTED_KEY = "ptech_cart_selected_v1";
const CART_VOUCHER_KEY = "ptech_cart_voucher_v1";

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

const sortByMostRecent = (items = [], metaMap = {}) => {
  return [...items].sort((a, b) => {
    const timeA = Number(a.lastAddedAt || metaMap[a.variantId]?.lastAddedAt || 0);
    const timeB = Number(b.lastAddedAt || metaMap[b.variantId]?.lastAddedAt || 0);
    return timeB - timeA;
  });
};

const enrichServerCartItems = (serverItems = []) => {
  const metaMap = loadJson(CART_META_KEY, {});
  const mapped = serverItems.map((item, idx) => {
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
    const originalPrice = rawOriginal > unitPrice ? rawOriginal : unitPrice;

    return {
      id: item.id,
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
      subtotal: Number(item.subtotal) || unitPrice * (Number(item.quantity) || 1),
      lastAddedAt: Number(meta.lastAddedAt) || 0,
    };
  });

  return sortByMostRecent(mapped, metaMap);
};

const computeTotalItems = (items = []) =>
  items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

// 1. Lấy giỏ hàng trực tiếp từ BE: GET /carts/my-cart
export const fetchCart = createAsyncThunk(
  "cart/fetchCart",
  async (_, { rejectWithValue }) => {
    if (!getToken()) {
      return [];
    }
    try {
      const serverCart = await getMyCart();
      return enrichServerCartItems(serverCart?.items || []);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

// 2. Thêm sản phẩm vào giỏ hàng trực tiếp trên BE: POST /carts/items
export const addItemToCart = createAsyncThunk(
  "cart/addItemToCart",
  async (payload, { rejectWithValue }) => {
    const {
      product,
      variant,
      selectedVersion,
      selectedColor,
      price,
      quantity = 1,
    } = payload;

    const variantId = variant?.id;
    if (!variantId) {
      return rejectWithValue(new Error("Không tìm thấy phiên bản sản phẩm hợp lệ"));
    }

    const unitPrice =
      Number(price) ||
      Number(variant?.discountedPrice) ||
      Number(variant?.price) ||
      Number(product?.price) ||
      0;
    const rawOrig = Number(variant?.price) || unitPrice;
    const originalPrice = rawOrig > unitPrice ? rawOrig : unitPrice;

    const rawImg =
      (variant?.imageUrl && !variant.imageUrl.includes("placehold.co")
        ? variant.imageUrl
        : null) ||
      product?.images?.[0] ||
      resolveProductImage(product, 0);

    // Lưu thông tin hiển thị (Phiên bản, Màu sắc, thời gian thêm mới nhất để排 lên đầu)
    const metaMap = loadJson(CART_META_KEY, {});
    metaMap[variantId] = {
      productId: product?.id,
      productName: product?.name || "Sản phẩm PTechStore",
      sku: variant?.sku || "",
      versionLabel: selectedVersion || "",
      colorName: selectedColor || "",
      imageUrl: rawImg,
      unitPrice,
      originalPrice,
      lastAddedAt: Date.now(),
    };
    saveJson(CART_META_KEY, metaMap);

    // Tự động tích chọn sản phẩm vừa thêm / vừa ấn mua ngay
    const currentSelected = loadJson(CART_SELECTED_KEY, {});
    currentSelected[String(variantId)] = true;
    saveJson(CART_SELECTED_KEY, currentSelected);

    try {
      const serverCart = await addCartItem({
        variantId,
        quantity,
      });
      const enriched = enrichServerCartItems(serverCart?.items || []);
      return {
        items: enriched,
        addedVariantId: String(variantId),
        selectedMap: currentSelected,
      };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

// 3. Cập nhật số lượng sản phẩm trên BE: PUT /carts/items/{cartItemId}
export const updateCartItemQty = createAsyncThunk(
  "cart/updateCartItemQty",
  async ({ item, quantity }, { rejectWithValue }) => {
    const nextQty = Math.max(1, Number(quantity) || 1);
    try {
      const serverCart = await updateCartItemQuantity(item.id, nextQty);
      return enrichServerCartItems(serverCart?.items || []);
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

// 4. Xóa 1 sản phẩm khỏi giỏ hàng trên BE: DELETE /carts/items/{cartItemId}
export const removeItemFromCart = createAsyncThunk(
  "cart/removeItemFromCart",
  async (item, { rejectWithValue }) => {
    const currentSelected = loadJson(CART_SELECTED_KEY, {});
    delete currentSelected[String(item.variantId)];
    saveJson(CART_SELECTED_KEY, currentSelected);

    try {
      const serverCart = await removeCartItem(item.id);
      const enriched = enrichServerCartItems(serverCart?.items || []);
      return { items: enriched, selectedMap: currentSelected };
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

// 5. Xóa toàn bộ giỏ hàng trên BE: DELETE /carts/my-cart/items
export const clearAllCartItems = createAsyncThunk(
  "cart/clearAllCartItems",
  async (_, { rejectWithValue }) => {
    saveJson(CART_SELECTED_KEY, {});
    try {
      await clearMyCart();
      return [];
    } catch (err) {
      return rejectWithValue(err);
    }
  }
);

const initialSelectedMap = getToken() ? loadJson(CART_SELECTED_KEY, {}) : {};
const initialAppliedVoucher = getToken() ? loadJson(CART_VOUCHER_KEY, null) : null;

const cartSlice = createSlice({
  name: "cart",
  initialState: {
    items: [],
    totalItems: 0,
    selectedMap: initialSelectedMap,
    appliedVoucher: initialAppliedVoucher,
    loading: false,
  },
  reducers: {
    setAppliedVoucher(state, action) {
      const nextVoucher = action.payload || null;
      state.appliedVoucher = nextVoucher;
      saveJson(CART_VOUCHER_KEY, nextVoucher);
    },
    toggleSelectItem(state, action) {
      const key = String(action.payload);
      const next = { ...state.selectedMap, [key]: !state.selectedMap[key] };
      if (!next[key]) delete next[key];
      state.selectedMap = next;
      saveJson(CART_SELECTED_KEY, next);
    },
    setSelectAllItems(state, action) {
      const shouldSelectAll = Boolean(action.payload);
      if (!shouldSelectAll) {
        state.selectedMap = {};
        saveJson(CART_SELECTED_KEY, {});
      } else {
        const next = {};
        state.items.forEach((it) => {
          next[String(it.variantId)] = true;
        });
        state.selectedMap = next;
        saveJson(CART_SELECTED_KEY, next);
      }
    },
    ensureVariantSelected(state, action) {
      const key = String(action.payload);
      const next = { ...state.selectedMap, [key]: true };
      state.selectedMap = next;
      saveJson(CART_SELECTED_KEY, next);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.items = action.payload || [];
        state.totalItems = computeTotalItems(state.items);
        state.selectedMap = loadJson(CART_SELECTED_KEY, state.selectedMap || {});
      })
      .addCase(addItemToCart.fulfilled, (state, action) => {
        state.items = action.payload?.items || [];
        state.totalItems = computeTotalItems(state.items);
        if (action.payload?.selectedMap) {
          state.selectedMap = action.payload.selectedMap;
        }
      })
      .addCase(updateCartItemQty.fulfilled, (state, action) => {
        state.items = action.payload || [];
        state.totalItems = computeTotalItems(state.items);
      })
      .addCase(removeItemFromCart.fulfilled, (state, action) => {
        state.items = action.payload?.items || [];
        state.totalItems = computeTotalItems(state.items);
        if (action.payload?.selectedMap) {
          state.selectedMap = action.payload.selectedMap;
        }
      })
      .addCase(clearAllCartItems.fulfilled, (state) => {
        state.items = [];
        state.totalItems = 0;
        state.selectedMap = {};
        state.appliedVoucher = null;
        saveJson(CART_VOUCHER_KEY, null);
      })
      .addCase(logout, (state) => {
        state.items = [];
        state.totalItems = 0;
        state.selectedMap = {};
        state.appliedVoucher = null;
        saveJson(CART_VOUCHER_KEY, null);
      });
  },
});

export const {
  toggleSelectItem,
  setSelectAllItems,
  ensureVariantSelected,
  setAppliedVoucher,
} = cartSlice.actions;

export default cartSlice.reducer;
