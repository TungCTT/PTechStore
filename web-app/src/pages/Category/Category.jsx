import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import CategoryBanners from "../../components/category/CategoryBanners/CategoryBanners";
import CategoryBrandAndNeeds from "../../components/category/CategoryBrandAndNeeds/CategoryBrandAndNeeds";
import CategoryFeaturedSection from "../../components/category/CategoryFeaturedSection/CategoryFeaturedSection";
import CategoryFilterAndSort from "../../components/category/CategoryFilterAndSort/CategoryFilterAndSort";
import CategoryInfoAndNews from "../../components/category/CategoryInfoAndNews/CategoryInfoAndNews";
import CategoryProductGrid from "../../components/category/CategoryProductGrid/CategoryProductGrid";
import CategoryTopNav from "../../components/category/CategoryTopNav/CategoryTopNav";
import {
  CATEGORY_PRODUCTS,
  FEATURED_PRODUCTS,
  LAPTOP_BRANDS,
  PRICE_RANGE_OPTIONS,
  mapApiProductToCard,
} from "../../components/category/categoryData";
import useNotification from "../../hooks/useNotification";
import { getAllBrands } from "../../services/brandService";
import { getAllCategories } from "../../services/categoryService";
import {
  filterProductsByPrice,
  getFeaturedProducts,
} from "../../services/productService";
import "./Category.css";

const CATEGORY_DISPLAY_NAMES = {
  laptop: "Laptop",
  cpu: "CPU - Bộ vi xử lý",
  main: "Mainboard - Bo mạch chủ",
  mainboard: "Mainboard - Bo mạch chủ",
  vga: "VGA - Card màn hình",
  "card-man-hinh": "VGA - Card màn hình",
  "graphics-card": "VGA - Card màn hình",
  ram: "RAM máy tính",
  "o-cung-ssd": "Ổ cứng SSD",
  "o-cung-hdd": "Ổ cứng HDD",
  "o-cung": "Ổ cứng SSD / HDD",
  case: "Case máy tính",
  "case-may-tinh": "Case máy tính",
  nguon: "Nguồn máy tính (PSU)",
  "nguon-may-tinh": "Nguồn máy tính (PSU)",
  "tan-nhiet-cpu": "Tản nhiệt CPU",
  "tan-nhiet-case": "Tản nhiệt Case",
  "tan-nhiet": "Tản nhiệt PC",
  "man-hinh": "Màn hình máy tính",
  monitor: "Màn hình máy tính",
  chuot: "Chuột máy tính",
  "chuot-may-tinh": "Chuột máy tính",
  "ban-phim": "Bàn phím",
  "tai-nghe": "Tai nghe",
};

const CATEGORY_SLUG_ALIASES = {
  mainboard: "main",
  "card-man-hinh": "vga",
  "graphics-card": "vga",
  "nguon-may-tinh": "nguon",
  "case-may-tinh": "case",
  "chuot-may-tinh": "chuot",
  monitor: "man-hinh",
};

const PARENT_CATEGORY_FALLBACKS = {
  "o-cung-ssd": "o-cung",
  "o-cung-hdd": "o-cung",
  "tan-nhiet-cpu": "tan-nhiet",
  "tan-nhiet-case": "tan-nhiet",
  vga: "graphics-card",
};

const FALLBACK_CATEGORY_PRODUCTS = {
  cpu: [
    {
      id: "fb-cat-cpu-1",
      brand: "intel",
      name: "CPU Intel Core i7-14700K (20 Nhân 28 Luồng)",
      cpuTag: "LGA1700",
      gpuTag: "5.6 GHz",
      specLine: "20 Nhân / 28 Luồng • Fullbox",
      price: 10490000,
      oldPrice: 11990000,
      discountPercent: 13,
      smemberText: "P-Member giảm đến 105.000đ",
      studentText: "Bảo hành chính hãng 36 tháng",
      promoNote: "Miễn phí lắp đặt khi Build PC tại PTechStore",
      image: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=500&q=80",
    },
  ],
  "o-cung-ssd": [
    {
      id: "fb-cat-ssd-1",
      brand: "samsung",
      name: "Ổ cứng SSD Samsung 990 PRO 1TB PCIe Gen 4.0 NVMe M.2",
      cpuTag: "1TB NVMe",
      gpuTag: "7450 MB/s",
      specLine: "PCIe Gen 4.0 • M.2 2280",
      price: 2890000,
      oldPrice: 3390000,
      discountPercent: 15,
      smemberText: "P-Member giảm đến 29.000đ",
      studentText: "Bảo hành chính hãng 60 tháng",
      promoNote: "Hỗ trợ nâng cấp SSD lấy liền tại PTechStore",
      image: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=500&q=80",
    },
  ],
  "o-cung-hdd": [
    {
      id: "fb-cat-hdd-1",
      brand: "samsung",
      name: "Ổ cứng HDD Seagate Barracuda 2TB 3.5 inch SATA III 7200RPM",
      cpuTag: "2TB SATA",
      gpuTag: "7200RPM",
      specLine: "3.5 inch • Cache 256MB",
      price: 1690000,
      oldPrice: 1990000,
      discountPercent: 15,
      smemberText: "P-Member giảm đến 17.000đ",
      studentText: "Bảo hành chính hãng 24 tháng",
      promoNote: "Miễn phí lắp đặt khi Build PC tại PTechStore",
      image: "https://images.unsplash.com/photo-1531492746076-161ca9bcad58?auto=format&fit=crop&w=500&q=80",
    },
  ],
  "tan-nhiet-cpu": [
    {
      id: "fb-cat-cool-cpu-1",
      brand: "corsair",
      name: "Tản nhiệt nước AIO Corsair iCUE LINK H150i RGB 360mm",
      cpuTag: "AIO 360mm",
      gpuTag: "ARGB",
      specLine: "3 Quạt 120mm • Intel / AMD",
      price: 4690000,
      oldPrice: 5290000,
      discountPercent: 11,
      smemberText: "P-Member giảm đến 47.000đ",
      studentText: "Bảo hành chính hãng 60 tháng",
      promoNote: "Miễn phí lắp đặt khi Build PC tại PTechStore",
      image: "https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=500&q=80",
    },
  ],
  "tan-nhiet-case": [
    {
      id: "fb-cat-cool-case-1",
      brand: "corsair",
      name: "Bộ 3 Quạt Tản Nhiệt Case Corsair iCUE AR120 RGB 120mm",
      cpuTag: "3x 120mm",
      gpuTag: "PWM ARGB",
      specLine: "Tốc độ 1850 RPM • Độ ồn thấp",
      price: 1190000,
      oldPrice: 1390000,
      discountPercent: 14,
      smemberText: "P-Member giảm đến 12.000đ",
      studentText: "Bảo hành chính hãng 24 tháng",
      promoNote: "Miễn phí lắp đặt khi Build PC tại PTechStore",
      image: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=500&q=80",
    },
  ],
};

export default function Category() {
  const { categorySlug = "laptop" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showSuccess } = useNotification();

  const [selectedBrand, setSelectedBrand] = useState("all");
  const [selectedPriceRange, setSelectedPriceRange] = useState("all");
  const [activeFilters, setActiveFilters] = useState({});
  const [activeSort, setActiveSort] = useState("popular");
  const [likedIds, setLikedIds] = useState({});
  const [apiCards, setApiCards] = useState([]);
  const [featuredCards, setFeaturedCards] = useState([]);
  const [categoryNameFromApi, setCategoryNameFromApi] = useState("");
  const [availableBrands, setAvailableBrands] = useState([
    { id: "all", label: "Tất cả", color: "#1e293b", isText: true },
  ]);

  const isLaptopCategory = categorySlug.toLowerCase() === "laptop";

  const minPriceParam = searchParams.get("minPrice");
  const maxPriceParam = searchParams.get("maxPrice");
  const priceLabelParam = searchParams.get("priceLabel");
  const keywordParam = searchParams.get("keyword");

  const normalizedCatSlug =
    CATEGORY_SLUG_ALIASES[categorySlug.toLowerCase()] ||
    categorySlug.toLowerCase();

  useEffect(() => {
    setSelectedBrand("all");
    setSelectedPriceRange("all");
    setActiveFilters({});
  }, [categorySlug]);

  useEffect(() => {
    let active = true;
    const loadCategoryProducts = async () => {
      try {
        const [categories, brands] = await Promise.all([
          getAllCategories().catch(() => []),
          getAllBrands().catch(() => []),
        ]);

        let matchedCategory = categories.find(
          (c) =>
            c.slug?.toLowerCase() === normalizedCatSlug ||
            c.slug?.toLowerCase() === categorySlug.toLowerCase() ||
            c.name?.toLowerCase() === categorySlug.toLowerCase()
        );

        let allCatList = [];
        let res = { content: [] };

        if (matchedCategory?.id) {
          const allCatRes = await filterProductsByPrice({
            categoryId: matchedCategory.id,
            page: 0,
            size: 100,
          });
          allCatList = allCatRes?.content || [];
          res =
            minPriceParam != null || maxPriceParam != null
              ? await filterProductsByPrice({
                  categoryId: matchedCategory.id,
                  minPrice:
                    minPriceParam != null ? Number(minPriceParam) : undefined,
                  maxPrice:
                    maxPriceParam != null ? Number(maxPriceParam) : undefined,
                  page: 0,
                  size: 100,
                })
              : allCatRes;
        }

        // Fallback sang danh mục cha (vd: o-cung-ssd/o-cung-hdd -> o-cung, tan-nhiet-cpu/case -> tan-nhiet, vga -> graphics-card)
        if (allCatList.length === 0) {
          const parentSlug = PARENT_CATEGORY_FALLBACKS[normalizedCatSlug];
          const parentCategory = parentSlug
            ? categories.find((c) => c.slug?.toLowerCase() === parentSlug)
            : null;
          if (parentCategory?.id) {
            matchedCategory = matchedCategory || parentCategory;
            const parentAllRes = await filterProductsByPrice({
              categoryId: parentCategory.id,
              page: 0,
              size: 100,
            });
            allCatList = parentAllRes?.content || [];
            res =
              minPriceParam != null || maxPriceParam != null
                ? await filterProductsByPrice({
                    categoryId: parentCategory.id,
                    minPrice:
                      minPriceParam != null ? Number(minPriceParam) : undefined,
                    maxPrice:
                      maxPriceParam != null ? Number(maxPriceParam) : undefined,
                    page: 0,
                    size: 100,
                  })
                : parentAllRes;
          }
        }

        let featuredList = [];
        if (matchedCategory?.id) {
          try {
            featuredList = await getFeaturedProducts(matchedCategory.id, 8);
          } catch {
            featuredList = [];
          }
        }

        if (active) {
          setCategoryNameFromApi(matchedCategory?.name || "");
          setFeaturedCards(
            Array.isArray(featuredList) && featuredList.length > 0
              ? featuredList.map((p, idx) => mapApiProductToCard(p, idx))
              : []
          );
        }

        const list = res?.content || [];
        if (active) {
          const mapped = list.map((p, idx) => mapApiProductToCard(p, idx));
          setApiCards(mapped);

          // Chỉ hiển thị đúng các brand thực tế có sản phẩm trong category hiện tại
          const brandMap = new Map();
          allCatList.forEach((p) => {
            if (p.brand?.name) {
              const slugKey = (
                p.brand.slug || p.brand.name
              ).toLowerCase();
              if (!brandMap.has(slugKey)) {
                const matchedFromAll = brands.find(
                  (b) =>
                    b.slug?.toLowerCase() === slugKey ||
                    b.name?.toLowerCase() === p.brand.name.toLowerCase()
                );
                const laptopStyle = LAPTOP_BRANDS.find(
                  (lb) =>
                    lb.id === slugKey ||
                    (slugKey === "apple" && lb.id === "apple")
                );
                brandMap.set(slugKey, {
                  id: matchedFromAll?.slug || slugKey,
                  label:
                    isLaptopCategory && slugKey === "apple"
                      ? "MacBook"
                      : p.brand.name,
                  color: laptopStyle?.color || "#1e293b",
                  fontWeight: laptopStyle?.fontWeight || 800,
                  fontStyle: laptopStyle?.fontStyle,
                });
              }
            }
          });

          const categoryBrands = Array.from(brandMap.values());
          setAvailableBrands([
            { id: "all", label: "Tất cả", color: "#1e293b", isText: true },
            ...(categoryBrands.length > 0
              ? categoryBrands
              : isLaptopCategory
                ? LAPTOP_BRANDS.slice(1)
                : []),
          ]);
        }
      } catch {
        if (active) setApiCards([]);
      }
    };

    loadCategoryProducts();
    window.scrollTo(0, 0);
    return () => {
      active = false;
    };
  }, [categorySlug, normalizedCatSlug, minPriceParam, maxPriceParam, isLaptopCategory]);

  const baseProducts = useMemo(() => {
    if (apiCards.length > 0) return apiCards;
    if (minPriceParam != null || maxPriceParam != null) return [];
    if (isLaptopCategory) return CATEGORY_PRODUCTS;
    return FALLBACK_CATEGORY_PRODUCTS[normalizedCatSlug] || [];
  }, [apiCards, isLaptopCategory, normalizedCatSlug, minPriceParam, maxPriceParam]);

  const displayedProducts = useMemo(() => {
    let list = [...baseProducts];

    if (keywordParam) {
      const q = keywordParam.trim().toLowerCase();
      const matchedByKeyword = list.filter(
        (item) =>
          item.name?.toLowerCase().includes(q) ||
          item.brand?.toLowerCase().includes(q) ||
          item.cpuTag?.toLowerCase().includes(q) ||
          item.gpuTag?.toLowerCase().includes(q)
      );
      if (matchedByKeyword.length > 0) {
        list = matchedByKeyword;
      }
    }

    if (activeFilters["in-stock"]) {
      list = list.filter((item) => item.inStock !== false);
    }

    if (selectedBrand && selectedBrand !== "all") {
      list = list.filter(
        (item) => item.brand?.toLowerCase() === selectedBrand.toLowerCase()
      );
    }

    if (selectedPriceRange && selectedPriceRange !== "all") {
      const range = PRICE_RANGE_OPTIONS.find((r) => r.id === selectedPriceRange);
      if (range) {
        if (range.min != null) list = list.filter((item) => item.price >= range.min);
        if (range.max != null) list = list.filter((item) => item.price <= range.max);
      }
    }

    if (minPriceParam != null) {
      const minVal = Number(minPriceParam);
      if (!Number.isNaN(minVal)) {
        list = list.filter((item) => item.price >= minVal);
      }
    }

    if (maxPriceParam != null) {
      const maxVal = Number(maxPriceParam);
      if (!Number.isNaN(maxVal)) {
        list = list.filter((item) => item.price <= maxVal);
      }
    }

    if (activeFilters["new-arrival"] && activeSort === "popular") {
      list.sort((a, b) => String(b.id).localeCompare(String(a.id)));
    } else if (activeSort === "hot-promo") {
      list.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    } else if (activeSort === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (activeSort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    }

    return list;
  }, [
    baseProducts,
    keywordParam,
    activeFilters,
    selectedBrand,
    selectedPriceRange,
    minPriceParam,
    maxPriceParam,
    activeSort,
  ]);

  const currentCategoryTitle =
    CATEGORY_DISPLAY_NAMES[categorySlug.toLowerCase()] ||
    categoryNameFromApi ||
    categorySlug;

  const handleToggleFilter = (filterId) => {
    setActiveFilters((prev) => ({ ...prev, [filterId]: !prev[filterId] }));
  };

  const handleToggleLike = (id) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="cat-page">
      <CategoryTopNav categoryName={currentCategoryTitle} />

      <div className="container cat-main">
        <CategoryBanners />

        <CategoryBrandAndNeeds
          categoryTitle={
            isLaptopCategory ? "Máy tính laptop" : currentCategoryTitle
          }
          brands={availableBrands}
          selectedBrand={selectedBrand}
          onSelectBrand={(brandId) => {
            if (brandId === "all") {
              setSelectedBrand("all");
            } else {
              navigate(`/category/${categorySlug}/${brandId}`);
            }
          }}
          onNotify={showSuccess}
        />

        {isLaptopCategory && (
          <CategoryFeaturedSection
            products={
              featuredCards.length > 0
                ? featuredCards
                : apiCards.length > 0
                ? apiCards.slice(0, 8)
                : FEATURED_PRODUCTS
            }
            likedIds={likedIds}
            onToggleLike={handleToggleLike}
          />
        )}

        <CategoryFilterAndSort
          activeFilters={activeFilters}
          onToggleFilter={handleToggleFilter}
          activeSort={activeSort}
          onSelectSort={setActiveSort}
          selectedPriceRange={selectedPriceRange}
          onSelectPriceRange={setSelectedPriceRange}
          brandOptions={availableBrands}
          selectedBrand={selectedBrand}
          onSelectBrand={setSelectedBrand}
          onResetFilters={() => {
            setActiveFilters({});
            setSelectedPriceRange("all");
            setSelectedBrand("all");
          }}
        />

        {(minPriceParam != null || maxPriceParam != null || keywordParam) && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "14px",
              fontSize: "13px",
              color: "#1e293b",
            }}
          >
            <span>Đang lọc:</span>
            {(minPriceParam != null || maxPriceParam != null) && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "5px 12px",
                  borderRadius: "8px",
                  background: "#fef2f2",
                  border: "1px solid #d70018",
                  color: "#d70018",
                  fontWeight: 700,
                }}
              >
                {priceLabelParam || "Theo khoảng giá"}
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete("minPrice");
                    next.delete("maxPrice");
                    next.delete("priceLabel");
                    setSearchParams(next);
                  }}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#d70018",
                    fontWeight: 800,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  ✕
                </button>
              </span>
            )}
            {keywordParam && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "5px 12px",
                  borderRadius: "8px",
                  background: "#eff6ff",
                  border: "1px solid #2563eb",
                  color: "#1d4ed8",
                  fontWeight: 700,
                }}
              >
                Từ khóa: {keywordParam}
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete("keyword");
                    setSearchParams(next);
                  }}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#1d4ed8",
                    fontWeight: 800,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  ✕
                </button>
              </span>
            )}
          </div>
        )}

        <CategoryProductGrid
          products={displayedProducts}
          likedIds={likedIds}
          onToggleLike={handleToggleLike}
          totalRemaining={displayedProducts.length}
          onLoadMore={() =>
            showSuccess(`Đã hiển thị toàn bộ danh sách ${currentCategoryTitle}!`)
          }
        />

        <CategoryInfoAndNews />
      </div>
    </div>
  );
}
