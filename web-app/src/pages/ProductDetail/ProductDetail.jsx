import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import ProductBreadcrumb from "../../components/productDetail/ProductBreadcrumb/ProductBreadcrumb";
import ProductBundlesAndAccessories from "../../components/productDetail/ProductBundlesAndAccessories/ProductBundlesAndAccessories";
import ProductCommitments from "../../components/productDetail/ProductCommitments/ProductCommitments";
import ProductGallery from "../../components/productDetail/ProductGallery/ProductGallery";
import ProductPreOrderForm from "../../components/productDetail/ProductPreOrderForm/ProductPreOrderForm";
import ProductPromotions from "../../components/productDetail/ProductPromotions/ProductPromotions";
import ProductPurchasePanel from "../../components/productDetail/ProductPurchasePanel/ProductPurchasePanel";
import ProductQaSection from "../../components/productDetail/ProductQaSection/ProductQaSection";
import ProductReviewsSection from "../../components/productDetail/ProductReviewsSection/ProductReviewsSection";
import ProductSpecifications from "../../components/productDetail/ProductSpecifications/ProductSpecifications";
import RelatedProductsSection from "../../components/productDetail/RelatedProductsSection/RelatedProductsSection";
import { resolveProductImage } from "../../components/category/categoryData";
import {
  DEFAULT_RELATED,
  buildProductView,
} from "../../components/productDetail/productDetailData";
import useNotification from "../../hooks/useNotification";
import { getAllProducts, getProductById } from "../../services/productService";
import "./ProductDetail.css";

const getVariantAttr = (variant, keyType) => {
  const attrs = variant?.attributes || [];
  if (keyType === "version") {
    return (
      attrs.find(
        (a) =>
          a.name?.toLowerCase().includes("phiên bản") ||
          a.name?.toLowerCase() === "phien ban"
      )?.value || null
    );
  }
  if (keyType === "color") {
    return (
      attrs.find((a) => a.name?.toLowerCase().includes("màu"))?.value || null
    );
  }
  return null;
};

export default function ProductDetail() {
  const { productId } = useParams();
  const { showSuccess } = useNotification();

  const [apiProduct, setApiProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState(DEFAULT_RELATED);
  const [selectedVersion, setSelectedVersion] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [likedIds, setLikedIds] = useState({});

  // Refs for the 2-column differential / synchronized scroll
  const twoColRef = useRef(null);
  const leftColRef = useRef(null);
  const rightColRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      let loadedProduct = null;
      if (productId) {
        try {
          const data = await getProductById(productId);
          if (active && data) {
            loadedProduct = data;
            setApiProduct(data);
            setActiveImageIdx(0);
          }
        } catch {
          // Sẽ fallback lấy sản phẩm đầu tiên từ danh sách thực tế bên dưới
        }
      }

      try {
        const all = await getAllProducts();
        const scopedProducts = Array.isArray(all)
          ? all.filter(
              (p) =>
                !["dien-thoai", "may-tinh-bang"].includes(
                  (p.category?.slug || "").toLowerCase()
                )
            )
          : [];
        const sourceAll = scopedProducts.length > 0 ? scopedProducts : all;
        if (active && Array.isArray(sourceAll) && sourceAll.length > 0) {
          if (!loadedProduct) {
            loadedProduct = sourceAll[0];
            setApiProduct(sourceAll[0]);
            setActiveImageIdx(0);
          }
          const others = sourceAll.filter(
            (p) => String(p.id) !== String(loadedProduct?.id || productId)
          );
          const sourceList = others.length > 0 ? others : sourceAll;
          const mapped = sourceList.slice(0, 4).map((p, index) => {
            const firstVariant = p.variants?.[0];
            const rawPrice = Number(firstVariant?.price) || 25990000;
            const rawDiscounted = Number(firstVariant?.discountedPrice);
            const hasPromo = rawDiscounted > 0 && rawDiscounted < rawPrice;
            const price = hasPromo ? rawDiscounted : rawPrice;
            const oldPrice = hasPromo
              ? rawPrice
              : Math.round((price * 1.15) / 10000) * 10000;
            const discountPercent =
              oldPrice > price
                ? Math.round(((oldPrice - price) / oldPrice) * 100)
                : 15;
            return {
              id: p.id,
              brandName: (p.brand?.name || "APPLE").toUpperCase(),
              name: p.name,
              price,
              oldPrice,
              discountPercent,
              promoNote: "Giảm đến 50% khi mua kèm máy",
              image: resolveProductImage(p, index),
            };
          });
          setRelatedProducts(mapped);
        }
      } catch {
        // Giữ nguyên relatedProducts mặc định nếu lỗi tải danh sách gợi ý
      }
    };
    loadProduct();
    window.scrollTo(0, 0);
    return () => {
      active = false;
    };
  }, [productId]);

  const productView = useMemo(() => buildProductView(apiProduct), [apiProduct]);

  // Khởi tạo Phiên bản & Màu sắc mặc định theo variant đầu tiên của sản phẩm
  useEffect(() => {
    const firstVariant = productView.variants?.[0];
    const initVer =
      getVariantAttr(firstVariant, "version") ||
      productView.versions?.[0]?.label ||
      null;
    const initCol =
      getVariantAttr(firstVariant, "color") ||
      productView.colors?.[0]?.name ||
      null;
    setSelectedVersion(initVer);
    setSelectedColor(initCol);
  }, [productView]);

  // Tìm đúng variant khớp với (selectedVersion + selectedColor)
  const matchedVariant = useMemo(() => {
    const variants = productView.variants || [];
    if (variants.length === 0) return null;

    // 1. Khớp cả Phiên bản lẫn Màu sắc
    const exactMatch = variants.find((v) => {
      const vVer = getVariantAttr(v, "version");
      const vCol = getVariantAttr(v, "color");
      const verOk = !selectedVersion || !vVer || vVer === selectedVersion;
      const colOk = !selectedColor || !vCol || vCol === selectedColor;
      return verOk && colOk;
    });
    if (exactMatch) return exactMatch;

    // 2. Nếu tổ hợp chưa có đủ, ưu tiên khớp theo Phiên bản đang chọn
    if (selectedVersion) {
      const byVer = variants.find(
        (v) => getVariantAttr(v, "version") === selectedVersion
      );
      if (byVer) return byVer;
    }

    // 3. Hoặc khớp theo Màu sắc đang chọn
    if (selectedColor) {
      const byCol = variants.find(
        (v) => getVariantAttr(v, "color") === selectedColor
      );
      if (byCol) return byCol;
    }

    return variants[0];
  }, [productView.variants, selectedVersion, selectedColor]);

  const currentPrice =
    matchedVariant?.discountedPrice ||
    matchedVariant?.price ||
    productView.price;

  const currentSmemberDiscount = Math.round(currentPrice * 0.01);

  const handleSelectVersion = (versionLabel) => {
    setSelectedVersion(versionLabel);
    const variants = productView.variants || [];
    const hasExactCombo = variants.some(
      (v) =>
        getVariantAttr(v, "version") === versionLabel &&
        (!selectedColor || getVariantAttr(v, "color") === selectedColor)
    );
    if (!hasExactCombo) {
      const firstMatching = variants.find(
        (v) => getVariantAttr(v, "version") === versionLabel
      );
      const nextColor = getVariantAttr(firstMatching, "color");
      if (nextColor) setSelectedColor(nextColor);
    }
  };

  const handleSelectColor = (colorName, idx) => {
    setSelectedColor(colorName);
    const variants = productView.variants || [];
    const hasExactCombo = variants.some(
      (v) =>
        getVariantAttr(v, "color") === colorName &&
        (!selectedVersion || getVariantAttr(v, "version") === selectedVersion)
    );
    if (!hasExactCombo) {
      const firstMatching = variants.find(
        (v) => getVariantAttr(v, "color") === colorName
      );
      const nextVer = getVariantAttr(firstMatching, "version");
      if (nextVer) setSelectedVersion(nextVer);
    }
    if (idx !== undefined && idx < productView.images.length) {
      setActiveImageIdx(idx);
    }
  };

  const getPriceForColor = (colorName) => {
    const variants = productView.variants || [];
    const combo =
      variants.find(
        (v) =>
          getVariantAttr(v, "color") === colorName &&
          (!selectedVersion || getVariantAttr(v, "version") === selectedVersion)
      ) || variants.find((v) => getVariantAttr(v, "color") === colorName);
    return combo?.discountedPrice || combo?.price || currentPrice;
  };

  // Differential 2-column scroll synchronization
  useEffect(() => {
    let rafId = null;

    const updateColumnsScroll = () => {
      const containerEl = twoColRef.current;
      const leftEl = leftColRef.current;
      const rightEl = rightColRef.current;

      if (!containerEl || !leftEl || !rightEl) return;

      if (window.innerWidth <= 960) {
        leftEl.style.transform = "none";
        rightEl.style.transform = "none";
        containerEl.style.minHeight = "auto";
        return;
      }

      const leftHeight = leftEl.offsetHeight;
      const rightHeight = rightEl.offsetHeight;
      const maxHeight = Math.max(leftHeight, rightHeight);
      containerEl.style.minHeight = `${maxHeight}px`;

      const diff = Math.abs(leftHeight - rightHeight);
      if (diff < 8) {
        leftEl.style.transform = "none";
        rightEl.style.transform = "none";
        return;
      }

      const viewportHeight = window.innerHeight;
      const rect = containerEl.getBoundingClientRect();
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const containerTop = rect.top + scrollY;

      const totalScrollable = Math.max(
        1,
        containerTop + maxHeight - viewportHeight + 48
      );
      const progress = Math.min(1, Math.max(0, scrollY / totalScrollable));

      if (leftHeight > rightHeight) {
        leftEl.style.transform = "translate3d(0, 0, 0)";
        rightEl.style.transform = `translate3d(0, ${progress * (leftHeight - rightHeight)
          }px, 0)`;
      } else {
        rightEl.style.transform = "translate3d(0, 0, 0)";
        leftEl.style.transform = `translate3d(0, ${progress * (rightHeight - leftHeight)
          }px, 0)`;
      }
    };

    const onScrollOrResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateColumnsScroll);
    };

    updateColumnsScroll();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize);

    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(onScrollOrResize)
        : null;
    if (observer) {
      if (leftColRef.current) observer.observe(leftColRef.current);
      if (rightColRef.current) observer.observe(rightColRef.current);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      if (observer) observer.disconnect();
    };
  }, [productView]);

  const toggleLike = (id) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="pdp-page">
      <ProductBreadcrumb breadcrumbs={productView.breadcrumbs} />

      <div className="container pdp-main">
        {/* ========== 2-COLUMN SYNCHRONIZED SCROLL AREA ========== */}
        <div className="pdp-two-col" ref={twoColRef}>
          {/* ---------- LEFT COLUMN ---------- */}
          <div className="pdp-col-left" ref={leftColRef}>
            <ProductGallery
              name={productView.name}
              images={productView.images}
              activeImageIdx={activeImageIdx}
              onSelectImage={setActiveImageIdx}
              isLiked={Boolean(likedIds.main)}
              onToggleLike={() => toggleLike("main")}
            />
            <ProductCommitments commitments={productView.commitments} />
            <ProductSpecifications specifications={productView.specifications} />
          </div>

          {/* ---------- RIGHT COLUMN ---------- */}
          <div className="pdp-col-right" ref={rightColRef}>
            <ProductPurchasePanel
              currentPrice={currentPrice}
              smemberDiscount={currentSmemberDiscount}
              versions={productView.versions}
              selectedVersion={selectedVersion}
              onSelectVersion={handleSelectVersion}
              colors={productView.colors}
              selectedColor={selectedColor}
              onSelectColor={handleSelectColor}
              getPriceForColor={getPriceForColor}
            />
            <ProductPromotions />
            <ProductPreOrderForm
              product={productView}
              selectedVariant={matchedVariant}
              selectedVersion={selectedVersion}
              selectedColor={selectedColor}
              currentPrice={currentPrice}
              onNotify={showSuccess}
            />
            <ProductBundlesAndAccessories onNotify={showSuccess} />
          </div>
        </div>

        {/* ========== FULL-WIDTH BOTTOM SECTIONS ========== */}
        <RelatedProductsSection
          relatedProducts={relatedProducts}
          likedIds={likedIds}
          onToggleLike={toggleLike}
        />
        <ProductReviewsSection
          productName={productView.name}
          onNotify={showSuccess}
        />
        <ProductQaSection onNotify={showSuccess} />
      </div>

      {/* Floating Contact Button */}
      <button type="button" className="pdp-floating-contact">
        <span>Liên hệ</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        >
          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </svg>
      </button>
    </div>
  );
}
