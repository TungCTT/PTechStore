import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  formatVND,
  resolveProductImage,
} from "../../components/category/categoryData";
import { ALL_15_CATEGORIES } from "../../components/home/megaMenuData";
import { POST_LOGIN_REDIRECT_KEY } from "../../components/productDetail/ProductPreOrderForm/ProductPreOrderForm";
import useAuth from "../../hooks/useAuth";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch } from "../../redux/hooks";
import { addItemToCart } from "../../redux/slices/cartSlice";
import { getAllProducts } from "../../services/productService";
import "./BuildPc.css";

const BUILD_PC_STORAGE_KEY = "ptech_build_pc_config_v1";

const CATEGORY_IMAGE_BY_SLUG = Object.fromEntries(
  ALL_15_CATEGORIES.map((c) => [c.slug, c.image])
);

const BUILD_GROUPS = [
  {
    id: "core",
    stepLabel: "Bước 1",
    title: "Linh kiện cốt lõi (Thùng máy PC)",
    slots: [
      { key: "cpu", label: "CPU", slug: "cpu", aliases: ["cpu"] },
      { key: "main", label: "Mainboard", slug: "main", aliases: ["main", "mainboard"] },
      { key: "vga", label: "Card màn hình", slug: "vga", aliases: ["vga", "graphics-card", "card-man-hinh"] },
      { key: "ram", label: "RAM", slug: "ram", aliases: ["ram"] },
      { key: "o-cung-ssd", label: "Ổ cứng SSD", slug: "o-cung-ssd", aliases: ["o-cung-ssd", "o-cung"], keywordHint: "ssd" },
      { key: "o-cung-hdd", label: "Ổ cứng HDD", slug: "o-cung-hdd", aliases: ["o-cung-hdd", "o-cung"], keywordHint: "hdd" },
      { key: "case", label: "Case máy tính", slug: "case", aliases: ["case", "case-may-tinh"] },
      { key: "nguon", label: "Nguồn máy tính", slug: "nguon", aliases: ["nguon", "nguon-may-tinh"] },
    ],
  },
  {
    id: "cooling",
    stepLabel: "Bước 2",
    title: "Hệ thống tản nhiệt & Làm mát",
    slots: [
      { key: "tan-nhiet-cpu", label: "Tản nhiệt CPU", slug: "tan-nhiet-cpu", aliases: ["tan-nhiet-cpu", "tan-nhiet"], keywordHint: "cpu" },
      { key: "tan-nhiet-case", label: "Tản nhiệt Case", slug: "tan-nhiet-case", aliases: ["tan-nhiet-case", "tan-nhiet"], keywordHint: "case" },
    ],
  },
  {
    id: "peripherals",
    stepLabel: "Bước 3",
    title: "Màn hình & Gaming Gear đi kèm",
    slots: [
      { key: "man-hinh", label: "Màn hình", slug: "man-hinh", aliases: ["man-hinh", "monitor"] },
      { key: "chuot", label: "Chuột", slug: "chuot", aliases: ["chuot", "chuot-may-tinh"] },
      { key: "ban-phim", label: "Bàn phím", slug: "ban-phim", aliases: ["ban-phim"] },
      { key: "tai-nghe", label: "Tai nghe", slug: "tai-nghe", aliases: ["tai-nghe"] },
    ],
  },
];

const FALLBACK_BUILD_PARTS = {
  cpu: [
    { id: "fb-cpu-1", name: "CPU Intel Core i7-14700K (20 Nhân 28 Luồng)", brandName: "Intel", price: 10490000, specText: "LGA1700 • Lên đến 5.6 GHz", isFallback: true },
    { id: "fb-cpu-2", name: "CPU AMD Ryzen 7 7800X3D (8 Nhân 16 Luồng)", brandName: "AMD", price: 10990000, specText: "AM5 • 96MB L3 Cache", isFallback: true },
  ],
  main: [
    { id: "fb-main-1", name: "Mainboard ASUS ROG Strix B760-F Gaming WiFi DDR5", brandName: "ASUS", price: 6290000, specText: "Intel B760 • ATX DDR5", isFallback: true },
    { id: "fb-main-2", name: "Mainboard MSI MAG B650 Tomahawk WiFi", brandName: "MSI", price: 5890000, specText: "AMD B650 • Wi-Fi 6E", isFallback: true },
  ],
  vga: [
    { id: "fb-vga-1", name: "VGA ASUS TUF Gaming GeForce RTX 4070 Super 12GB", brandName: "ASUS", price: 18490000, specText: "12GB GDDR6X • 3 Quạt", isFallback: true },
  ],
  ram: [
    { id: "fb-ram-1", name: "RAM Kingston Fury Beast RGB 32GB (2x16GB) DDR5 6000MHz", brandName: "Kingston", price: 3190000, specText: "32GB DDR5 • 6000MHz", isFallback: true },
  ],
  "o-cung-ssd": [
    { id: "fb-ssd-1", name: "Ổ cứng SSD Samsung 990 PRO 1TB PCIe Gen 4.0 NVMe M.2", brandName: "Samsung", price: 2890000, specText: "1TB NVMe Gen 4 • 7450 MB/s", isFallback: true },
  ],
  "o-cung-hdd": [
    { id: "fb-hdd-1", name: "Ổ cứng HDD Seagate Barracuda 2TB 3.5 inch 7200RPM", brandName: "Seagate", price: 1690000, specText: "2TB SATA III • 7200RPM", isFallback: true },
  ],
  case: [
    { id: "fb-case-1", name: "Case Corsair 4000D Airflow Tempered Glass", brandName: "Corsair", price: 2190000, specText: "Mid-Tower • ATX / mATX", isFallback: true },
  ],
  nguon: [
    { id: "fb-psu-1", name: "Nguồn Corsair RM850e 850W 80 Plus Gold Full Modular", brandName: "Corsair", price: 3290000, specText: "850W • 80 Plus Gold", isFallback: true },
  ],
  "tan-nhiet-cpu": [
    { id: "fb-cool-cpu-1", name: "Tản nhiệt nước AIO Corsair iCUE LINK H150i RGB 360mm", brandName: "Corsair", price: 4690000, specText: "Rad 360mm • ARGB", isFallback: true },
  ],
  "tan-nhiet-case": [
    { id: "fb-cool-case-1", name: "Bộ 3 Quạt Tản Nhiệt Case Corsair iCUE AR120 RGB 120mm", brandName: "Corsair", price: 1190000, specText: "3x 120mm • PWM ARGB", isFallback: true },
  ],
  "man-hinh": [
    { id: "fb-mon-1", name: "Màn hình Gaming LG UltraGear 27GR75Q-B 27 inch 2K 165Hz", brandName: "LG", price: 6490000, specText: "27 inch • 2K QHD IPS 165Hz", isFallback: true },
  ],
  chuot: [
    { id: "fb-mouse-1", name: "Chuột Gaming Logitech G Pro X Superlight 2 Wireless", brandName: "Logitech", price: 3590000, specText: "60g • 32.000 DPI", isFallback: true },
  ],
  "ban-phim": [
    { id: "fb-kb-1", name: "Bàn phím cơ không dây Akko MonsGeek M1W V3 Nhôm CNC", brandName: "Akko", price: 2590000, specText: "Layout 75% • 3 Mode", isFallback: true },
  ],
  "tai-nghe": [
    { id: "fb-headset-1", name: "Tai nghe Gaming Razer BlackShark V2 Pro Wireless", brandName: "Razer", price: 4290000, specText: "Không dây • Micro HyperClear", isFallback: true },
  ],
};

const normalizeProductOption = (p, index, fallbackSlug) => {
  const firstVariant = p.variants?.[0] || null;
  const price =
    Number(firstVariant?.discountedPrice) ||
    Number(firstVariant?.price) ||
    Number(p.price) ||
    0;
  const specs = Array.isArray(p.specifications) ? p.specifications : [];
  const specText = specs
    .slice(0, 2)
    .map((s) => `${s.name}: ${s.value}`)
    .join(" • ");

  return {
    id: p.id,
    name: p.name,
    brandName: p.brand?.name || "Chính hãng",
    price,
    specText: specText || p.description || "Bảo hành chính hãng PTechStore",
    image: resolveProductImage(
      { ...p, category: p.category || { slug: fallbackSlug } },
      index
    ),
    rawProduct: p,
    variant: firstVariant,
    selectedVersion:
      firstVariant?.attributes?.find((a) =>
        a.name?.toLowerCase().includes("phiên bản")
      )?.value || "",
    selectedColor:
      firstVariant?.attributes?.find((a) =>
        a.name?.toLowerCase().includes("màu")
      )?.value || "",
    isFallback: Boolean(p.isFallback),
  };
};

export default function BuildPc() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [allProducts, setAllProducts] = useState([]);
  const [selectedMap, setSelectedMap] = useState(() => {
    try {
      const saved = localStorage.getItem(BUILD_PC_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [activeSlot, setActiveSlot] = useState(null);
  const [modalSearch, setModalSearch] = useState("");
  const [submittingCart, setSubmittingCart] = useState(false);

  useEffect(() => {
    let active = true;
    getAllProducts()
      .then((res) => {
        if (active && Array.isArray(res)) {
          setAllProducts(res);
        }
      })
      .catch(() => {});
    window.scrollTo(0, 0);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BUILD_PC_STORAGE_KEY, JSON.stringify(selectedMap));
    } catch {
      // Ignore storage errors
    }
  }, [selectedMap]);

  useEffect(() => {
    if (!activeSlot) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setActiveSlot(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSlot]);

  const modalOptions = useMemo(() => {
    if (!activeSlot) return [];
    const aliasSet = new Set(activeSlot.aliases);

    let matched = allProducts.filter((p) => {
      const slug = (p.category?.slug || "").toLowerCase();
      if (!aliasSet.has(slug)) return false;

      if (slug === "o-cung" && activeSlot.keywordHint) {
        const nameLower = (p.name || "").toLowerCase();
        if (activeSlot.keywordHint === "hdd") {
          return nameLower.includes("hdd");
        }
        if (activeSlot.keywordHint === "ssd") {
          return nameLower.includes("ssd") || !nameLower.includes("hdd");
        }
      }

      if (slug === "tan-nhiet" && activeSlot.keywordHint) {
        const nameLower = (p.name || "").toLowerCase();
        if (activeSlot.keywordHint === "case") {
          return nameLower.includes("case") || nameLower.includes("quạt case");
        }
        if (activeSlot.keywordHint === "cpu") {
          return !nameLower.includes("tản nhiệt case") && !nameLower.includes("quạt case");
        }
      }

      return true;
    });

    let normalized = matched.map((p, idx) =>
      normalizeProductOption(p, idx, activeSlot.slug)
    );

    if (normalized.length === 0) {
      const fallbacks = FALLBACK_BUILD_PARTS[activeSlot.key] || [];
      normalized = fallbacks.map((fb, idx) => ({
        ...fb,
        image:
          CATEGORY_IMAGE_BY_SLUG[activeSlot.slug] ||
          resolveProductImage({ name: fb.name }, idx),
      }));
    }

    const q = modalSearch.trim().toLowerCase();
    if (!q) return normalized;
    return normalized.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.brandName.toLowerCase().includes(q) ||
        item.specText.toLowerCase().includes(q)
    );
  }, [activeSlot, allProducts, modalSearch]);

  const selectedEntries = useMemo(
    () =>
      Object.entries(selectedMap)
        .filter(([, entry]) => Boolean(entry?.product))
        .map(([key, entry]) => ({ key, ...entry })),
    [selectedMap]
  );

  const selectedCount = selectedEntries.length;
  const totalUnitCount = selectedEntries.reduce(
    (sum, item) => sum + (Number(item.quantity) || 1),
    0
  );

  const rawTotal = selectedEntries.reduce(
    (sum, item) => sum + (Number(item.product.price) || 0) * (Number(item.quantity) || 1),
    0
  );

  const hasCorePart = selectedEntries.some((item) =>
    ["cpu", "main", "vga", "ram", "case", "nguon"].includes(item.key)
  );
  const hasMonitor = Boolean(selectedMap["man-hinh"]?.product);
  const comboDiscount = hasCorePart && hasMonitor ? 500000 : 0;
  const finalTotal = Math.max(0, rawTotal - comboDiscount);

  const handleOpenPicker = (slot) => {
    setModalSearch("");
    setActiveSlot(slot);
  };

  const handleSelectOption = (option) => {
    if (!activeSlot) return;
    setSelectedMap((prev) => ({
      ...prev,
      [activeSlot.key]: {
        slotLabel: activeSlot.label,
        product: option,
        quantity: prev[activeSlot.key]?.quantity || 1,
      },
    }));
    setActiveSlot(null);
    showSuccess(`Đã chọn ${option.name} cho mục ${activeSlot.label}`);
  };

  const handleUpdateQty = (slotKey, delta) => {
    setSelectedMap((prev) => {
      const current = prev[slotKey];
      if (!current) return prev;
      const nextQty = Math.max(1, (Number(current.quantity) || 1) + delta);
      return {
        ...prev,
        [slotKey]: { ...current, quantity: nextQty },
      };
    });
  };

  const handleRemoveSlot = (slotKey) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
  };

  const handleResetBuild = () => {
    setSelectedMap({});
    showSuccess("Đã làm mới toàn bộ cấu hình Build PC!");
  };

  const handleAddAllToCart = async () => {
    if (selectedEntries.length === 0) {
      showError("Vui lòng chọn ít nhất 1 linh kiện trước khi thêm vào giỏ hàng!");
      return;
    }

    if (!isAuthenticated) {
      try {
        sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, "/build-pc");
      } catch {
        // Ignore storage error
      }
      showError("Vui lòng đăng nhập P-Member để thêm cấu hình vào giỏ hàng!");
      navigate("/login");
      return;
    }

    const syncableEntries = selectedEntries.filter(
      (entry) => entry.product?.variant?.id && !entry.product?.isFallback
    );

    if (syncableEntries.length === 0) {
      showError("Các sản phẩm mẫu offline chưa có mã variant trên máy chủ để thêm vào giỏ hàng!");
      return;
    }

    setSubmittingCart(true);
    let addedCount = 0;
    let firstVariantId = null;

    try {
      for (const entry of syncableEntries) {
        const { product, quantity } = entry;
        const result = await dispatch(
          addItemToCart({
            product: product.rawProduct || {
              id: product.id,
              name: product.name,
              images: [product.image],
            },
            variant: product.variant,
            selectedVersion: product.selectedVersion,
            selectedColor: product.selectedColor,
            price: product.price,
            quantity: Number(quantity) || 1,
          })
        ).unwrap();

        addedCount += 1;
        if (!firstVariantId) {
          firstVariantId = result?.addedVariantId || product.variant.id;
        }
      }

      if (addedCount > 0) {
        showSuccess(`Đã thêm ${addedCount} linh kiện Build PC vào giỏ hàng!`);
        navigate("/cart", {
          state: firstVariantId
            ? { autoSelectVariantId: String(firstVariantId) }
            : undefined,
        });
      }
    } catch (err) {
      showError(err?.message || "Có lỗi xảy ra khi thêm cấu hình vào giỏ hàng!");
    } finally {
      setSubmittingCart(false);
    }
  };

  return (
    <div className="buildpc-page">
      {/* Breadcrumb */}
      <div className="buildpc-breadcrumb-bar">
        <div className="container buildpc-breadcrumb">
          <Link to="/">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3l9 8h-3v9h-5v-6H11v6H6v-9H3l9-8z" />
            </svg>
            <span>Trang chủ</span>
          </Link>
          <span>/</span>
          <span className="buildpc-breadcrumb__current">
            Xây dựng cấu hình PC (Build PC)
          </span>
        </div>
      </div>

      <div className="container">
        <div className="buildpc-header">
          <div>
            <h1 className="buildpc-title">
              Xây Dựng Cấu Hình PC 
            </h1>
            <p className="buildpc-subtitle">
              Chọn linh kiện theo từng bước — Miễn phí công lắp ráp, cài đặt &amp;
              bảo hành chính hãng 36 tháng tại PTechStore.
            </p>
          </div>

          <button
            type="button"
            className="buildpc-reset-btn"
            onClick={handleResetBuild}
            disabled={selectedCount === 0}
          >
            <span>↺</span>
            <span>Làm mới cấu hình</span>
          </button>
        </div>

        <div className="buildpc-layout">
          {/* LEFT: 14 SLOTS IN 3 GROUPS */}
          <div className="buildpc-groups">
            {BUILD_GROUPS.map((group) => {
              const groupPickedCount = group.slots.filter(
                (s) => Boolean(selectedMap[s.key]?.product)
              ).length;

              return (
                <section key={group.id} className="buildpc-group-card">
                  <div className="buildpc-group-head">
                    <h2 className="buildpc-group-title">
                      <span className="buildpc-group-badge">
                        {group.stepLabel}
                      </span>
                      <span>{group.title}</span>
                    </h2>
                    <span className="buildpc-group-count">
                      Đã chọn {groupPickedCount}/{group.slots.length}
                    </span>
                  </div>

                  <div className="buildpc-rows">
                    {group.slots.map((slot) => {
                      const entry = selectedMap[slot.key];
                      const chosen = entry?.product;
                      const thumbUrl =
                        chosen?.image || CATEGORY_IMAGE_BY_SLUG[slot.slug];

                      return (
                        <div
                          key={slot.key}
                          className={`buildpc-row ${
                            chosen ? "is-selected" : ""
                          }`}
                        >
                          <div className="buildpc-row-left">
                            <img
                              src={thumbUrl}
                              alt={chosen ? chosen.name : slot.label}
                              className="buildpc-row-thumb"
                            />

                            <div className="buildpc-row-info">
                              <span className="buildpc-row-label">
                                {slot.label}
                              </span>
                              {chosen && (
                                <>
                                  {chosen.isFallback ? (
                                    <span className="buildpc-row-selected-name">
                                      {chosen.name}
                                    </span>
                                  ) : (
                                    <Link
                                      to={`/products/${chosen.id}`}
                                      className="buildpc-row-selected-name"
                                    >
                                      {chosen.name}
                                    </Link>
                                  )}
                                  <div className="buildpc-row-selected-meta">
                                    <span className="buildpc-row-price">
                                      {formatVND(chosen.price)}
                                    </span>
                                    <span className="buildpc-row-brand">
                                      • {chosen.brandName}
                                    </span>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="buildpc-row-actions">
                            {chosen && (
                              <div className="buildpc-qty-box">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQty(slot.key, -1)}
                                  aria-label="Giảm số lượng"
                                >
                                  −
                                </button>
                                <span>{entry.quantity || 1}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateQty(slot.key, 1)}
                                  aria-label="Tăng số lượng"
                                >
                                  +
                                </button>
                              </div>
                            )}

                            <button
                              type="button"
                              className={`buildpc-choose-btn ${
                                chosen ? "is-change" : ""
                              }`}
                              onClick={() => handleOpenPicker(slot)}
                            >
                              {chosen ? "Đổi" : "Chọn"}
                            </button>

                            {chosen && (
                              <button
                                type="button"
                                className="buildpc-remove-btn"
                                onClick={() => handleRemoveSlot(slot.key)}
                                aria-label={`Xóa ${slot.label}`}
                                title="Xóa linh kiện"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* RIGHT: STICKY SUMMARY PANEL */}
          <aside className="buildpc-summary-card">
            <h3 className="buildpc-summary-title">Tổng quan cấu hình</h3>

            <div className="buildpc-summary-stats">
              <div className="buildpc-summary-stat-row">
                <span>Danh mục đã chọn</span>
                <strong>{selectedCount} / 14</strong>
              </div>
              <div className="buildpc-summary-stat-row">
                <span>Tổng số lượng sản phẩm</span>
                <strong>{totalUnitCount} món</strong>
              </div>
              <div className="buildpc-summary-stat-row">
                <span>Tạm tính linh kiện</span>
                <strong>{formatVND(rawTotal)}</strong>
              </div>
              {comboDiscount > 0 && (
                <div className="buildpc-summary-stat-row buildpc-summary-discount">
                  <span>Ưu đãi mua kèm Màn hình</span>
                  <strong>-{formatVND(comboDiscount)}</strong>
                </div>
              )}
            </div>

            <div className="buildpc-summary-total-box">
              <span>Tổng chi phí dự kiến</span>
              <strong>{formatVND(finalTotal)}</strong>
            </div>

            <ul className="buildpc-perks-list">
              <li>✅ Miễn phí lắp ráp, đi dây gọn đẹp &amp; cài Windows</li>
              <li>✅ Bảo hành chính hãng lên đến 36 tháng</li>
              <li>✅ Giảm thêm 500.000đ khi Build PC kèm Màn hình</li>
              <li>✅ Hỗ trợ trả góp 0% • Giao nhanh nội thành 2H</li>
            </ul>

            <button
              type="button"
              className="buildpc-add-cart-btn"
              onClick={handleAddAllToCart}
              disabled={selectedCount === 0 || submittingCart}
            >
              {submittingCart
                ? "Đang thêm vào giỏ hàng..."
                : "Thêm tất cả vào giỏ hàng"}
            </button>
          </aside>
        </div>
      </div>

      {/* COMPONENT PICKER MODAL */}
      {activeSlot && (
        <div
          className="buildpc-modal-overlay"
          onClick={() => setActiveSlot(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="buildpc-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="buildpc-modal-head">
              <h3>Chọn {activeSlot.label}</h3>
              <button
                type="button"
                className="buildpc-modal-close"
                onClick={() => setActiveSlot(null)}
                aria-label="Đóng"
              >
                ✕
              </button>
            </div>

            <div className="buildpc-modal-toolbar">
              <input
                type="text"
                className="buildpc-modal-search"
                placeholder={`Tìm kiếm ${activeSlot.label} theo tên hoặc thương hiệu...`}
                value={modalSearch}
                onChange={(e) => setModalSearch(e.target.value)}
                autoFocus
              />
              <Link
                to={`/category/${activeSlot.slug}`}
                className="hcs-viewall-link"
                onClick={() => setActiveSlot(null)}
              >
                Xem trang danh mục ›
              </Link>
            </div>

            <div className="buildpc-modal-body">
              {modalOptions.length === 0 ? (
                <div className="hcs-empty-state">
                  Không tìm thấy sản phẩm phù hợp với từ khóa "{modalSearch}".
                </div>
              ) : (
                modalOptions.map((option) => (
                  <div key={option.id} className="buildpc-modal-item">
                    <div className="buildpc-modal-item-left">
                      <img src={option.image} alt={option.name} />
                      <div className="buildpc-modal-item-info">
                        <h4>{option.name}</h4>
                        <span className="buildpc-modal-item-specs">
                          Hãng: {option.brandName} • {option.specText}
                        </span>
                      </div>
                    </div>

                    <div className="buildpc-modal-item-right">
                      <strong className="buildpc-modal-item-price">
                        {formatVND(option.price)}
                      </strong>
                      <button
                        type="button"
                        className="buildpc-modal-pick-btn"
                        onClick={() => handleSelectOption(option)}
                      >
                        Chọn linh kiện
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
