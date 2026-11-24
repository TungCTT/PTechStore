import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import catalogService from "../../services/catalogService";
import inventoryService from "../../services/inventoryService";
import orderService from "../../services/orderService";
import refundService from "../../services/refundService";
import userService from "../../services/userService";
import { loadCacheSnapshot, saveCacheSnapshot } from "../../services/localStorageService";

const initialCache = loadCacheSnapshot("master") || { data: {}, updatedAt: null };

export const fetchAllAdminData = createAsyncThunk(
  "adminData/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const results = await Promise.allSettled([
        catalogService.getCategories(),
        catalogService.getBrands(),
        catalogService.getProductsAdmin(),
        Promise.resolve([]),
        inventoryService.getSuppliers(),
        inventoryService.getStockEntries(),
        orderService.getOrders(),
        orderService.getVouchers(),
        orderService.getPromotions(),
        userService.getUsers(),
        refundService.getRefundRequests(),
      ]);

      const unwrap = (res, fallback = []) =>
        res.status === "fulfilled" && Array.isArray(res.value) ? res.value : fallback;

      const products = unwrap(results[2]);
      let variants = unwrap(results[3]);

      // Nếu API /product-variants chưa trả về hoặc sản phẩm đã nhúng sẵn variants
      if (variants.length === 0 && products.length > 0) {
        const extracted = [];
        products.forEach((p) => {
          if (Array.isArray(p.variants)) {
            p.variants.forEach((v) =>
              extracted.push({ ...v, productId: v.productId || p.id })
            );
          }
        });
        variants = extracted;
      }

      const now = Date.now();
      const payload = {
        categories: unwrap(results[0]),
        brands: unwrap(results[1]),
        products,
        variants,
        suppliers: unwrap(results[4]),
        stockEntries: unwrap(results[5]),
        orders: unwrap(results[6]),
        vouchers: unwrap(results[7]),
        promotions: unwrap(results[8]),
        users: unwrap(results[9]),
        refundRequests: unwrap(results[10]),
        syncedAt: now,
        lastSyncedAt: now,
      };

      saveCacheSnapshot("master", payload);
      return payload;
    } catch (error) {
      return rejectWithValue(error);
    }
  }
);

const upsertById = (list, item) => {
  if (!item || item.id === undefined) return list;
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx >= 0) {
    const next = [...list];
    next[idx] = { ...next[idx], ...item };
    return next;
  }
  return [item, ...list];
};

const initialState = {
  categories: initialCache.data?.categories || [],
  brands: initialCache.data?.brands || [],
  products: initialCache.data?.products || [],
  variants: initialCache.data?.variants || [],
  suppliers: initialCache.data?.suppliers || [],
  stockEntries: initialCache.data?.stockEntries || [],
  orders: initialCache.data?.orders || [],
  vouchers: initialCache.data?.vouchers || [],
  promotions: initialCache.data?.promotions || [],
  users: initialCache.data?.users || [],
  refundRequests: initialCache.data?.refundRequests || [],
  syncedAt: initialCache.data?.syncedAt || initialCache.updatedAt || null,
  lastSyncedAt: initialCache.data?.lastSyncedAt || initialCache.updatedAt || null,
  loading: false,
  syncing: false,
};

const adminDataSlice = createSlice({
  name: "adminData",
  initialState,
  reducers: {
    upsertCategory(state, action) {
      state.categories = upsertById(state.categories, action.payload);
    },
    removeCategoryLocal(state, action) {
      state.categories = state.categories.filter((c) => c.id !== action.payload);
    },
    upsertBrand(state, action) {
      state.brands = upsertById(state.brands, action.payload);
    },
    removeBrandLocal(state, action) {
      state.brands = state.brands.filter((b) => b.id !== action.payload);
    },
    upsertSupplier(state, action) {
      state.suppliers = upsertById(state.suppliers, action.payload);
    },
    removeSupplierLocal(state, action) {
      state.suppliers = state.suppliers.filter((s) => s.id !== action.payload);
    },
    upsertProduct(state, action) {
      state.products = upsertById(state.products, action.payload);
    },
    removeProductLocal(state, action) {
      state.products = state.products.filter((p) => p.id !== action.payload);
      state.variants = state.variants.filter(
        (v) => v.productId !== action.payload
      );
    },
    upsertVariant(state, action) {
      state.variants = upsertById(state.variants, action.payload);
    },
    removeVariantLocal(state, action) {
      state.variants = state.variants.filter((v) => v.id !== action.payload);
    },
    upsertStockEntry(state, action) {
      state.stockEntries = upsertById(state.stockEntries, action.payload);
    },
    removeStockEntryLocal(state, action) {
      state.stockEntries = state.stockEntries.filter(
        (e) => e.id !== action.payload
      );
    },
    upsertOrder(state, action) {
      state.orders = upsertById(state.orders, action.payload);
    },
    upsertRefundRequest(state, action) {
      state.refundRequests = upsertById(state.refundRequests || [], action.payload);
    },
    upsertVoucher(state, action) {
      state.vouchers = upsertById(state.vouchers, action.payload);
    },
    removeVoucherLocal(state, action) {
      state.vouchers = state.vouchers.filter((v) => v.id !== action.payload);
    },
    upsertPromotion(state, action) {
      state.promotions = upsertById(state.promotions, action.payload);
    },
    removePromotionLocal(state, action) {
      state.promotions = state.promotions.filter((p) => p.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllAdminData.pending, (state, action) => {
        if (action.meta?.arg?.silent) {
          state.syncing = true;
        } else {
          state.loading = true;
        }
      })
      .addCase(fetchAllAdminData.fulfilled, (state, action) => {
        Object.assign(state, action.payload);
        state.loading = false;
        state.syncing = false;
      })
      .addCase(fetchAllAdminData.rejected, (state) => {
        state.loading = false;
        state.syncing = false;
      });
  },
});

export const {
  upsertCategory,
  removeCategoryLocal,
  upsertBrand,
  removeBrandLocal,
  upsertSupplier,
  removeSupplierLocal,
  upsertProduct,
  removeProductLocal,
  upsertVariant,
  removeVariantLocal,
  upsertStockEntry,
  removeStockEntryLocal,
  upsertOrder,
  upsertRefundRequest,
  upsertVoucher,
  removeVoucherLocal,
  upsertPromotion,
  removePromotionLocal,
} = adminDataSlice.actions;

export default adminDataSlice.reducer;
