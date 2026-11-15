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
  mapApiProductToCard,
} from "../../components/category/categoryData";
import useNotification from "../../hooks/useNotification";
import { getAllBrands } from "../../services/brandService";
import { getAllCategories } from "../../services/categoryService";
import { filterProductsByPrice } from "../../services/productService";
import "./Category.css";

const CATEGORY_DISPLAY_NAMES = {
  laptop: "Laptop",
  "dien-thoai": "Điện thoại",
  "may-tinh-bang": "Máy tính bảng",
  "man-hinh": "Màn hình",
  cpu: "CPU - Bộ vi xử lý",
  main: "Mainboard - Bo mạch chủ",
  mainboard: "Mainboard - Bo mạch chủ",
  ram: "RAM máy tính",
  "o-cung": "Ổ cứng SSD / HDD",
  nguon: "Nguồn máy tính (PSU)",
  "nguon-may-tinh": "Nguồn máy tính (PSU)",
  vga: "VGA - Card màn hình",
  "tan-nhiet": "Tản nhiệt PC",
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

export default function Category() {
  const { categorySlug = "laptop" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showSuccess } = useNotification();

  const [selectedBrand, setSelectedBrand] = useState("all");
  const [activeFilters, setActiveFilters] = useState({});
  const [activeSort, setActiveSort] = useState("popular");
  const [likedIds, setLikedIds] = useState({});
  const [apiCards, setApiCards] = useState([]);
  const [categoryNameFromApi, setCategoryNameFromApi] = useState("");
  const [availableBrands, setAvailableBrands] = useState([
    { id: "all", label: "Tất cả", color: "#1e293b", isText: true },
  ]);

  const isLaptopCategory = categorySlug.toLowerCase() === "laptop";

  const minPriceParam = searchParams.get("minPrice");
  const maxPriceParam = searchParams.get("maxPrice");
  const priceLabelParam = searchParams.get("priceLabel");

  useEffect(() => {
    setSelectedBrand("all");
  }, [categorySlug]);

  useEffect(() => {
    let active = true;
    const loadCategoryProducts = async () => {
      try {
        const [categories, brands] = await Promise.all([
          getAllCategories().catch(() => []),
          getAllBrands().catch(() => []),
        ]);

        const normalizedCatSlug =
          CATEGORY_SLUG_ALIASES[categorySlug.toLowerCase()] ||
          categorySlug.toLowerCase();

        const matchedCategory = categories.find(
          (c) =>
            c.slug?.toLowerCase() === normalizedCatSlug ||
            c.slug?.toLowerCase() === categorySlug.toLowerCase() ||
            c.name?.toLowerCase() === categorySlug.toLowerCase()
        );

        if (active) {
          setCategoryNameFromApi(matchedCategory?.name || "");
        }

        // Lấy danh sách sản phẩm thuộc category này (không lọc giá để lấy chuẩn các brand thực tế của category)
        const allCatRes = await filterProductsByPrice({
          categoryId: matchedCategory?.id,
          page: 0,
          size: 100,
        });
        const allCatList = allCatRes?.content || [];

        // Nếu có lọc giá từ URL thì lọc tiếp hoặc gọi API với minPrice/maxPrice
        const res =
          minPriceParam != null || maxPriceParam != null
            ? await filterProductsByPrice({
                categoryId: matchedCategory?.id,
                minPrice:
                  minPriceParam != null ? Number(minPriceParam) : undefined,
                maxPrice:
                  maxPriceParam != null ? Number(maxPriceParam) : undefined,
                page: 0,
                size: 100,
              })
            : allCatRes;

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
                      : normalizedCatSlug === "dien-thoai" && slugKey === "apple"
                        ? "iPhone"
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
    window.scrollTo({ top: 0, behavior: "smooth" });
    return () => {
      active = false;
    };
  }, [categorySlug, minPriceParam, maxPriceParam, isLaptopCategory]);

  const baseProducts = useMemo(() => {
    if (apiCards.length > 0) return apiCards;
    if (minPriceParam != null || maxPriceParam != null) return [];
    return isLaptopCategory ? CATEGORY_PRODUCTS : [];
  }, [apiCards, isLaptopCategory, minPriceParam, maxPriceParam]);

  const displayedProducts = useMemo(() => {
    let list = [...baseProducts];

    if (selectedBrand && selectedBrand !== "all") {
      const byBrand = list.filter(
        (item) => item.brand?.toLowerCase() === selectedBrand.toLowerCase()
      );
      if (byBrand.length > 0) {
        list = byBrand;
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

    if (activeSort === "hot-promo") {
      list.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    } else if (activeSort === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (activeSort === "price-desc") {
      list.sort((a, b) => b.price - a.price);
    }

    return list;
  }, [baseProducts, selectedBrand, minPriceParam, maxPriceParam, activeSort]);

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
              apiCards.length > 0 ? apiCards.slice(0, 5) : FEATURED_PRODUCTS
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
        />

        {(minPriceParam != null || maxPriceParam != null) && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginBottom: "14px",
              fontSize: "13px",
              color: "#1e293b",
            }}
          >
            <span>Đang lọc theo mức giá:</span>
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
                onClick={() => setSearchParams({})}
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
