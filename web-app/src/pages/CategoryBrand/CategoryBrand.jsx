import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import CategoryBanners from "../../components/category/CategoryBanners/CategoryBanners";
import CategoryFilterAndSort from "../../components/category/CategoryFilterAndSort/CategoryFilterAndSort";
import { mapApiProductToCard } from "../../components/category/categoryData";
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
  "dien-thoai": "Điện thoại",
  "may-tinh-bang": "Máy tính bảng",
  "man-hinh": "Màn hình",
  cpu: "CPU - Bộ vi xử lý",
  main: "Mainboard",
  mainboard: "Mainboard",
  ram: "RAM",
  "o-cung": "Ổ cứng",
  nguon: "Nguồn máy tính",
  "nguon-may-tinh": "Nguồn máy tính",
  vga: "VGA - Card màn hình",
  "tan-nhiet": "Tản nhiệt",
  case: "Case - Vỏ máy tính",
  "case-may-tinh": "Case - Vỏ máy tính",
  chuot: "Chuột máy tính",
  "chuot-may-tinh": "Chuột máy tính",
  "ban-phim": "Bàn phím",
  "lot-chuot": "Lót chuột",
  "tai-nghe": "Tai nghe",
  "phu-kien": "Phụ kiện",
};

const CATEGORY_SLUG_ALIASES = {
  mainboard: "main",
  "nguon-may-tinh": "nguon",
  "case-may-tinh": "case",
  "chuot-may-tinh": "chuot",
  monitor: "man-hinh",
};

const BRAND_SLUG_ALIASES = {
  macbook: "apple",
  iphone: "apple",
  ipad: "apple",
};

export default function CategoryBrand() {
  const { categorySlug = "laptop", brandSlug = "asus" } = useParams();
  const { showSuccess } = useNotification();

  const [activeFilters, setActiveFilters] = useState({});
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

        if (!matchedCategory || !matchedBrand) {
          if (active) setApiBrandProducts([]);
          return;
        }

        const res = await filterProductsByPrice({
          categoryId: matchedCategory.id,
          brandId: matchedBrand.id,
          page: 0,
          size: 20,
        });

        const content = res?.content || [];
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
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    const list = [...baseProducts];

    if (activeSort === "hot-promo") {
      list.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    } else if (activeSort === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (activeSort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    }

    return list;
  }, [baseProducts, activeSort]);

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

