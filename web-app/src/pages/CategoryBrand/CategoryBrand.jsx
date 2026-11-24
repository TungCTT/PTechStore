import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import CategoryBanners from "../../components/category/CategoryBanners/CategoryBanners";
import CategoryFilterAndSort from "../../components/category/CategoryFilterAndSort/CategoryFilterAndSort";
import {
  PRICE_RANGE_OPTIONS,
  mapApiProductToCard,
} from "../../components/category/categoryData";
import BrandBreadcrumb from "../../components/categoryBrand/BrandBreadcrumb/BrandBreadcrumb";
import BrandInfoAndNews from "../../components/categoryBrand/BrandInfoAndNews/BrandInfoAndNews";
import BrandProductGrid from "../../components/categoryBrand/BrandProductGrid/BrandProductGrid";
import BrandSeriesAndVouchers from "../../components/categoryBrand/BrandSeriesAndVouchers/BrandSeriesAndVouchers";
import {
  BRAND_PRODUCTS,
  getBrandConfig,
} from "../../components/categoryBrand/categoryBrandData";
import useNotification from "../../hooks/useNotification";
import { getAllBrands } from "../../services/brandService";
import { getAllCategories } from "../../services/categoryService";
import { filterProductsByPrice } from "../../services/productService";
import "./CategoryBrand.css";

const CATEGORY_DISPLAY_NAMES = {
  laptop: "Laptop",
  cpu: "CPU - Bộ vi xử lý",
  main: "Mainboard",
  mainboard: "Mainboard",
  vga: "VGA - Card màn hình",
  "card-man-hinh": "VGA - Card màn hình",
  "graphics-card": "VGA - Card màn hình",
  ram: "RAM",
  "o-cung-ssd": "Ổ cứng SSD",
  "o-cung-hdd": "Ổ cứng HDD",
  "o-cung": "Ổ cứng",
  case: "Case máy tính",
  "case-may-tinh": "Case máy tính",
  nguon: "Nguồn máy tính",
  "nguon-may-tinh": "Nguồn máy tính",
  "tan-nhiet-cpu": "Tản nhiệt CPU",
  "tan-nhiet-case": "Tản nhiệt Case",
  "tan-nhiet": "Tản nhiệt",
  "man-hinh": "Màn hình",
  monitor: "Màn hình",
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

const BRAND_SLUG_ALIASES = {
  macbook: "apple",
};

export default function CategoryBrand() {
  const { categorySlug = "laptop", brandSlug = "asus" } = useParams();
  const { showSuccess } = useNotification();

  const [activeFilters, setActiveFilters] = useState({});
  const [selectedPriceRange, setSelectedPriceRange] = useState("all");
  const [activeSort, setActiveSort] = useState("popular");
  const [likedIds, setLikedIds] = useState({});
  const [apiBrandProducts, setApiBrandProducts] = useState([]);

  const categoryName =
    CATEGORY_DISPLAY_NAMES[categorySlug.toLowerCase()] || categorySlug;

  const brandConfig = useMemo(
    () => getBrandConfig(brandSlug, categoryName, categorySlug),
    [brandSlug, categoryName, categorySlug]
  );

  useEffect(() => {
    let active = true;

    const loadBrandProducts = async () => {
      try {
        const [categories, brands] = await Promise.all([
          getAllCategories().catch(() => []),
          getAllBrands().catch(() => []),
        ]);

        const normalizedCatSlug =
          CATEGORY_SLUG_ALIASES[categorySlug.toLowerCase()] ||
          categorySlug.toLowerCase();
        const normalizedBrandSlug =
          BRAND_SLUG_ALIASES[brandSlug.toLowerCase()] ||
          brandSlug.toLowerCase();

        const matchedCategory = categories.find(
          (c) =>
            c.slug?.toLowerCase() === normalizedCatSlug ||
            c.slug?.toLowerCase() === categorySlug.toLowerCase() ||
            c.name?.toLowerCase() === categorySlug.toLowerCase()
        );
        const matchedBrand = brands.find(
          (b) =>
            b.slug?.toLowerCase() === normalizedBrandSlug ||
            b.slug?.toLowerCase() === brandSlug.toLowerCase() ||
            b.name?.toLowerCase() === normalizedBrandSlug ||
            b.name?.toLowerCase() === brandSlug.toLowerCase()
        );

        let content = [];

        if (matchedCategory && matchedBrand) {
          const res = await filterProductsByPrice({
            categoryId: matchedCategory.id,
            brandId: matchedBrand.id,
            page: 0,
            size: 20,
          });
          content = res?.content || [];
        }

        if (content.length === 0 && matchedBrand) {
          const parentSlug = PARENT_CATEGORY_FALLBACKS[normalizedCatSlug];
          const parentCategory = parentSlug
            ? categories.find((c) => c.slug?.toLowerCase() === parentSlug)
            : null;
          if (parentCategory) {
            const parentRes = await filterProductsByPrice({
              categoryId: parentCategory.id,
              brandId: matchedBrand.id,
              page: 0,
              size: 20,
            });
            content = parentRes?.content || [];
          }
        }

        if (active && content.length > 0) {
          setApiBrandProducts(
            content.map((p, idx) => mapApiProductToCard(p, idx))
          );
        } else if (active) {
          setApiBrandProducts([]);
        }
      } catch {
        if (active) setApiBrandProducts([]);
      }
    };

    loadBrandProducts();
    window.scrollTo(0, 0);
    return () => {
      active = false;
    };
  }, [categorySlug, brandSlug]);

  const baseProducts = useMemo(() => {
    if (apiBrandProducts.length > 0) {
      return apiBrandProducts;
    }
    if (
      categorySlug.toLowerCase() === "laptop" &&
      brandSlug.toLowerCase() === "asus"
    ) {
      return BRAND_PRODUCTS;
    }
    return [];
  }, [apiBrandProducts, categorySlug, brandSlug]);

  const displayedProducts = useMemo(() => {
    let list = [...baseProducts];

    if (activeFilters["in-stock"]) {
      list = list.filter((item) => item.inStock !== false);
    }

    if (selectedPriceRange && selectedPriceRange !== "all") {
      const range = PRICE_RANGE_OPTIONS.find((r) => r.id === selectedPriceRange);
      if (range) {
        if (range.min != null) list = list.filter((item) => item.price >= range.min);
        if (range.max != null) list = list.filter((item) => item.price <= range.max);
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
  }, [baseProducts, activeFilters, selectedPriceRange, activeSort]);

  const handleToggleFilter = (filterId) => {
    setActiveFilters((prev) => ({ ...prev, [filterId]: !prev[filterId] }));
  };

  const handleToggleLike = (id) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="cb-page">
      <BrandBreadcrumb
        categorySlug={categorySlug}
        categoryName={categoryName}
        brandName={brandConfig.name}
      />

      <div className="container cb-main">
        <CategoryBanners banners={brandConfig.banners} />

        <BrandSeriesAndVouchers onNotify={showSuccess} />

        <CategoryFilterAndSort
          activeFilters={activeFilters}
          onToggleFilter={handleToggleFilter}
          activeSort={activeSort}
          onSelectSort={setActiveSort}
          selectedPriceRange={selectedPriceRange}
          onSelectPriceRange={setSelectedPriceRange}
          hideBrand
          onResetFilters={() => {
            setActiveFilters({});
            setSelectedPriceRange("all");
          }}
        />

        <BrandProductGrid
          products={displayedProducts}
          likedIds={likedIds}
          onToggleLike={handleToggleLike}
          totalRemaining={displayedProducts.length}
          onLoadMore={() =>
            showSuccess(`Đã hiển thị toàn bộ ${displayedProducts.length} sản phẩm ${brandConfig.heading}!`)
          }
        />

        <BrandInfoAndNews brandConfig={brandConfig} />
      </div>
    </div>
  );
}

