import { useEffect, useMemo, useState } from "react";
import useNotification from "../../hooks/useNotification";
import ProductCard from "./ProductCard";
import "./ProductCatalogSection.css";

const SAMPLE_PRODUCTS = [
  {
    id: "nexo-lap-1",
    category: "laptop",
    brand: "ASUS ROG",
    name: "Laptop Gaming Zephyrus G14 OLED (2026)",
    specs: ["Ryzen 9 8945HS", "RTX 4060 8GB", "32GB LPDDR5X", "1TB SSD"],
    price: 38990000,
    originalPrice: 42990000,
    stockLabel: "Sẵn hàng",
  },
  {
    id: "nexo-lap-2",
    category: "laptop",
    brand: "LENOVO THINKPAD",
    name: "Laptop Ultrabook ThinkPad X1 Carbon Gen 12 14″",
    specs: ["Core Ultra 7", "RAM 16GB", "512GB NVMe", "1.09 kg"],
    price: 29490000,
    originalPrice: 32990000,
    stockLabel: "Sẵn hàng",
  },
  {
    id: "nexo-cpu-1",
    category: "cpu",
    brand: "AMD RYZEN",
    name: "Vi xử lý AMD Ryzen 7 7800X3D (8 Nhân 16 Luồng)",
    specs: ["Socket AM5", "96MB 3D V-Cache", "Boost 5.0GHz", "120W TDP"],
    price: 10490000,
    originalPrice: 11690000,
    stockLabel: "Bán chạy",
  },
  {
    id: "nexo-gpu-1",
    category: "gpu",
    brand: "GIGABYTE AERO",
    name: "Card đồ họa GeForce RTX 4070 Super OC 12GB",
    specs: ["12GB GDDR6X", "DLSS 3.5", "3× WindForce", "Dài 300mm"],
    price: 16890000,
    originalPrice: 18490000,
    stockLabel: "Sẵn hàng",
  },
  {
    id: "nexo-ram-1",
    category: "ram",
    brand: "CORSAIR VENGEANCE",
    name: "Kit RAM DDR5 32GB (2×16GB) Bus 6000MHz CL30",
    specs: ["DDR5 Dual", "AMD EXPO / XMP", "CL30 Low Latency", "Tản nhôm"],
    price: 2890000,
    originalPrice: 3290000,
    stockLabel: "Sẵn hàng",
  },
  {
    id: "nexo-mon-1",
    category: "monitor",
    brand: "LG ULTRAGEAR",
    name: "Màn hình đồ họa & Gaming 27″ 4K Nano IPS 144Hz",
    specs: ["27 inch 4K", "144Hz 1ms", "98% DCI-P3", "USB-C 65W"],
    price: 9490000,
    originalPrice: 10990000,
    stockLabel: "Mới về",
  },
  {
    id: "nexo-ssd-1",
    category: "ssd",
    brand: "SAMSUNG 990 PRO",
    name: "Ổ cứng SSD NVMe PCIe Gen4 x4 M.2 2280 1TB",
    specs: ["Đọc 7450MB/s", "Ghi 6900MB/s", "DRAM Cache", "BH 5 năm"],
    price: 2490000,
    originalPrice: 2890000,
    stockLabel: "Sẵn hàng",
  },
  {
    id: "nexo-case-1",
    category: "case",
    brand: "NZXT FLOW",
    name: "Vỏ Case Mid-Tower Kính Cường Lực H6 Flow Dual-Chamber",
    specs: ["ATX / mATX", "Kính Panorama", "Kèm 3 Fan 120mm", "VGA tối đa 365mm"],
    price: 2690000,
    originalPrice: 2990000,
    stockLabel: "Sẵn hàng",
  },
];

const FILTER_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "laptop", label: "Laptop" },
  { key: "cpu", label: "CPU" },
  { key: "gpu", label: "Card Đồ Họa" },
  { key: "ram", label: "RAM" },
  { key: "monitor", label: "Màn Hình" },
  { key: "ssd", label: "Ổ Cứng SSD" },
  { key: "case", label: "Case & Nguồn" },
];

export default function ProductCatalogSection({ activeCategory = "all", onSelectCategory }) {
  const [sortBy, setSortBy] = useState("popular");
  const [denseMode, setDenseMode] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");
  const { showSuccess } = useNotification();

  useEffect(() => {
    const handleSearchEvent = (event) => {
      setSearchKeyword(event.detail?.keyword || "");
    };
    window.addEventListener("nexo:search", handleSearchEvent);
    return () => window.removeEventListener("nexo:search", handleSearchEvent);
  }, []);

  const filteredProducts = useMemo(() => {
    let list = SAMPLE_PRODUCTS.filter((item) => {
      if (activeCategory !== "all" && activeCategory !== "cooling") {
        if (item.category !== activeCategory) return false;
      }
      if (activeCategory === "cooling" && item.category !== "case") {
        return false;
      }
      if (searchKeyword.trim()) {
        const q = searchKeyword.toLowerCase();
        const matchName = item.name.toLowerCase().includes(q);
        const matchBrand = item.brand.toLowerCase().includes(q);
        const matchSpecs = item.specs.some((s) => s.toLowerCase().includes(q));
        return matchName || matchBrand || matchSpecs;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      list = [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [activeCategory, sortBy, searchKeyword]);

  const handleAddToCart = (product) => {
    showSuccess(`Đã thêm "${product.name}" vào giỏ hàng!`);
  };

  return (
    <section id="san-pham" aria-labelledby="ban-chay" className="container section-block">
      <div className="section-header">
        <div>
          <h2 id="ban-chay" className="section-title">
            Kệ hàng chính hãng
          </h2>
        </div>

        <div className="catalog-toolbar__controls">
          <div className="catalog-density" role="group" aria-label="Mật độ hiển thị">
            <button
              type="button"
              className={`catalog-density__btn${!denseMode ? " catalog-density__btn--active" : ""}`}
              onClick={() => setDenseMode(false)}
            >
              Chuẩn
            </button>
            <button
              type="button"
              className={`catalog-density__btn${denseMode ? " catalog-density__btn--active" : ""}`}
              onClick={() => setDenseMode(true)}
            >
              Compact
            </button>
          </div>

          <select
            className="catalog-sort"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Sắp xếp sản phẩm"
          >
            <option value="popular">Sắp xếp: Bán chạy nhất</option>
            <option value="price-asc">Giá: Thấp đến cao</option>
            <option value="price-desc">Giá: Cao đến thấp</option>
          </select>
        </div>
      </div>

      {/* Thanh lọc nhanh theo chuẩn Compact Mode */}
      <div className="catalog-filterbar">
        <div className="catalog-filterbar__pills" role="tablist" aria-label="Lọc theo danh mục">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeCategory === tab.key}
              className={`catalog-pill${
                activeCategory === tab.key ? " catalog-pill--active" : ""
              }`}
              onClick={() => onSelectCategory?.(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {searchKeyword.trim() && (
          <div className="catalog-filterbar__search-tag">
            <span>Từ khóa: &ldquo;{searchKeyword}&rdquo;</span>
            <button type="button" onClick={() => setSearchKeyword("")}>
              ✕ Xóa lọc
            </button>
          </div>
        )}
      </div>

      {filteredProducts.length > 0 ? (
        <div className={`catalog-grid${denseMode ? " catalog-grid--dense" : ""}`}>
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              dense={denseMode}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
      ) : (
        <div className="catalog-empty">
          <p>Không tìm thấy sản phẩm phù hợp với bộ lọc hiện tại.</p>
          <button
            type="button"
            className="catalog-pill catalog-pill--active"
            onClick={() => {
              onSelectCategory?.("all");
              setSearchKeyword("");
            }}
          >
            Xem tất cả sản phẩm
          </button>
        </div>
      )}
    </section>
  );
}
