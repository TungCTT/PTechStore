import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import CategoryFilterAndSort from "../../components/category/CategoryFilterAndSort/CategoryFilterAndSort";
import CategoryProductGrid from "../../components/category/CategoryProductGrid/CategoryProductGrid";
import CategoryTopNav from "../../components/category/CategoryTopNav/CategoryTopNav";
import {
  PRICE_RANGE_OPTIONS,
  mapApiProductToCard,
  resolveProductImage,
} from "../../components/category/categoryData";
import useNotification from "../../hooks/useNotification";
import { esSearchProducts, getAllProducts } from "../../services/productService";
import "./Search.css";

const QUICK_KEYWORDS = [
  "Laptop",
  "Bàn phím",
  "Chuột Gaming",
  "Ổ cứng SSD",
  "Tản nhiệt",
  "Màn hình",
  "MacBook",
  "RTX",
];

const mapEsDocToCard = (doc, idx = 0) => {
  const price = Number(doc.minPrice) || 0;
  const oldPrice = null;
  const discountPercent = 0;

  const catSlug = (doc.categorySlug || "").toLowerCase();
  const catName = doc.categoryName || "Sản phẩm";
  const isLaptop =
    catSlug === "laptop" || catName.toLowerCase() === "laptop";

  return {
    id: doc.id,
    brand: (doc.brandSlug || doc.brandName || "").toLowerCase(),
    brandName: doc.brandName || "Chính hãng",
    categorySlug: catSlug,
    categoryName: catName,
    isLaptop,
    name: doc.name,
    cpuTag: doc.brandName || "Chính hãng",
    gpuTag: catName,
    specLine: [doc.brandName, catName].filter(Boolean).join("  •  "),
    price,
    oldPrice,
    discountPercent,
    promoNote: "Tích điểm P-Member & dùng Voucher giảm đến 500.000đ",
    badgeOverlay: null,
    rating: Number(doc.averageRating) || 0,
    reviewCount: Number(doc.reviewCount) || 0,
    image: resolveProductImage(
      {
        name: doc.name,
        category: { slug: doc.categorySlug },
        images: doc.thumbnailUrl ? [{ url: doc.thumbnailUrl }] : [],
      },
      idx
    ),
  };
};

export default function Search() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showSuccess } = useNotification();

  const keyword = (searchParams.get("keyword") || "").trim();

  const [cards, setCards] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedBrand, setSelectedBrand] = useState("all");
  const [selectedPriceRange, setSelectedPriceRange] = useState("all");
  const [activeFilters, setActiveFilters] = useState({});
  const [activeSort, setActiveSort] = useState("popular");
  const [likedIds, setLikedIds] = useState({});

  useEffect(() => {
    setSelectedCategory("all");
    setSelectedBrand("all");
    setSelectedPriceRange("all");
    setActiveFilters({});
    setActiveSort("popular");
  }, [keyword]);

  useEffect(() => {
    let active = true;
    const fetchResults = async () => {
      setLoading(true);
      try {
        const [esRes, allProductsRes] = await Promise.allSettled([
          esSearchProducts({
            keyword: keyword || undefined,
            page: 0,
            size: 40,
          }),
          getAllProducts(),
        ]);
        if (!active) return;

        const res = esRes.status === "fulfilled" ? esRes.value : null;
        const list = res?.content || [];
        const productById = new Map();
        if (allProductsRes.status === "fulfilled" && Array.isArray(allProductsRes.value)) {
          allProductsRes.value.forEach((p) => {
            if (p?.id) productById.set(String(p.id), p);
          });
        }

        const mappedCards = list.map((doc, idx) => {
          const fullProduct = productById.get(String(doc.id));
          if (fullProduct) {
            const card = mapApiProductToCard(fullProduct, idx);
            return {
              ...card,
              categorySlug: (
                fullProduct.category?.slug ||
                doc.categorySlug ||
                ""
              ).toLowerCase(),
              categoryName:
                fullProduct.category?.name || doc.categoryName || "Sản phẩm",
              brand: (
                fullProduct.brand?.slug ||
                fullProduct.brand?.name ||
                doc.brandSlug ||
                doc.brandName ||
                ""
              ).toLowerCase(),
              brandName:
                fullProduct.brand?.name || doc.brandName || "Chính hãng",
            };
          }
          return mapEsDocToCard(doc, idx);
        });

        setCards(mappedCards);
        setTotalElements(res?.totalElements ?? list.length);
      } catch {
        if (!active) return;
        setCards([]);
        setTotalElements(0);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchResults();
    window.scrollTo(0, 0);
    return () => {
      active = false;
    };
  }, [keyword]);

  const categoryTabs = useMemo(() => {
    const map = new Map();
    cards.forEach((item) => {
      const slug = item.categorySlug || "khac";
      const existing = map.get(slug);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(slug, {
          slug,
          name: item.categoryName || "Khác",
          count: 1,
        });
      }
    });
    return Array.from(map.values());
  }, [cards]);

  const brandOptions = useMemo(() => {
    const map = new Map();
    cards.forEach((item) => {
      if (!item.brand) return;
      if (!map.has(item.brand)) {
        map.set(item.brand, {
          id: item.brand,
          label: item.brandName || item.brand,
        });
      }
    });
    const list = Array.from(map.values());
    if (list.length === 0) return [];
    return [{ id: "all", label: "Tất cả" }, ...list];
  }, [cards]);

  const displayedProducts = useMemo(() => {
    let list = [...cards];

    if (selectedCategory !== "all") {
      list = list.filter((item) => item.categorySlug === selectedCategory);
    }

    if (selectedBrand !== "all") {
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
    cards,
    selectedCategory,
    selectedBrand,
    selectedPriceRange,
    activeFilters,
    activeSort,
  ]);

  const handleToggleFilter = (filterId) => {
    setActiveFilters((prev) => ({ ...prev, [filterId]: !prev[filterId] }));
  };

  const handleToggleLike = (id) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="cat-page search-page">
      <CategoryTopNav
        categoryName={keyword ? `Tìm kiếm: "${keyword}"` : "Tìm kiếm sản phẩm"}
      />

      <div className="container cat-main">
        <div className="search-page__header">
          <h1 className="search-page__title">
            {keyword ? (
              <>
                Kết quả tìm kiếm cho{" "}
                <span className="search-page__keyword">&ldquo;{keyword}&rdquo;</span>
              </>
            ) : (
              "Tất cả sản phẩm"
            )}
          </h1>
          <p className="search-page__count">
            {loading
              ? "Đang tìm kiếm sản phẩm..."
              : `Tìm thấy ${totalElements} sản phẩm phù hợp`}
          </p>

          {categoryTabs.length > 1 && (
            <div className="search-page__cat-pills">
              <button
                type="button"
                className={`search-page__cat-pill ${
                  selectedCategory === "all" ? "is-active" : ""
                }`}
                onClick={() => setSelectedCategory("all")}
              >
                Tất cả ({cards.length})
              </button>
              {categoryTabs.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  className={`search-page__cat-pill ${
                    selectedCategory === cat.slug ? "is-active" : ""
                  }`}
                  onClick={() => setSelectedCategory(cat.slug)}
                >
                  {cat.name} ({cat.count})
                </button>
              ))}
            </div>
          )}
        </div>

        <CategoryFilterAndSort
          activeFilters={activeFilters}
          onToggleFilter={handleToggleFilter}
          activeSort={activeSort}
          onSelectSort={setActiveSort}
          selectedPriceRange={selectedPriceRange}
          onSelectPriceRange={setSelectedPriceRange}
          brandOptions={brandOptions}
          selectedBrand={selectedBrand}
          onSelectBrand={setSelectedBrand}
          hideInStock
          onResetFilters={() => {
            setActiveFilters({});
            setSelectedPriceRange("all");
            setSelectedBrand("all");
            setSelectedCategory("all");
          }}
        />

        {loading ? (
          <div className="search-page__state">
            <div className="search-page__spinner" />
            <p>Đang tải kết quả tìm kiếm...</p>
          </div>
        ) : displayedProducts.length > 0 ? (
          <CategoryProductGrid
            products={displayedProducts}
            likedIds={likedIds}
            onToggleLike={handleToggleLike}
            totalRemaining={displayedProducts.length}
            onLoadMore={() =>
              showSuccess(
                `Đã hiển thị toàn bộ ${displayedProducts.length} kết quả tìm kiếm!`
              )
            }
          />
        ) : (
          <div className="search-page__empty">
            <div className="search-page__empty-icon">🔍</div>
            <h2>Không tìm thấy sản phẩm nào phù hợp</h2>
            <p>
              Rất tiếc, chúng tôi không tìm thấy sản phẩm cho từ khóa{" "}
              <strong>&ldquo;{keyword}&rdquo;</strong>. Bạn có thể thử từ khóa
              khác hoặc chọn gợi ý bên dưới:
            </p>
            <div className="search-page__suggestions">
              {QUICK_KEYWORDS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  className="search-page__suggestion-chip"
                  onClick={() =>
                    navigate(`/search?keyword=${encodeURIComponent(kw)}`)
                  }
                >
                  {kw}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
