import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import ProductBreadcrumb from "../../components/productDetail/ProductBreadcrumb/ProductBreadcrumb";
import ProductCommitments from "../../components/productDetail/ProductCommitments/ProductCommitments";
import ProductGallery from "../../components/productDetail/ProductGallery/ProductGallery";
import ProductPreOrderForm, {
  POST_LOGIN_REDIRECT_KEY,
} from "../../components/productDetail/ProductPreOrderForm/ProductPreOrderForm";
import ProductPromotions from "../../components/productDetail/ProductPromotions/ProductPromotions";
import ProductPurchasePanel from "../../components/productDetail/ProductPurchasePanel/ProductPurchasePanel";
import ProductQaSection from "../../components/productDetail/ProductQaSection/ProductQaSection";
import ProductReviewsSection from "../../components/productDetail/ProductReviewsSection/ProductReviewsSection";
import ProductSpecifications from "../../components/productDetail/ProductSpecifications/ProductSpecifications";
import ProductStickyBar from "../../components/productDetail/ProductStickyBar/ProductStickyBar";
import ProductStoreAndPaymentInfo from "../../components/productDetail/ProductStoreAndPaymentInfo/ProductStoreAndPaymentInfo";
import RelatedProductsSection from "../../components/productDetail/RelatedProductsSection/RelatedProductsSection";
import { resolveProductImage } from "../../components/category/categoryData";
import { buildProductView } from "../../components/productDetail/productDetailData";
import useAuth from "../../hooks/useAuth";
import useNotification from "../../hooks/useNotification";
import { useAppDispatch } from "../../redux/hooks";
import { addItemToCart } from "../../redux/slices/cartSlice";
import {
  getAllProducts,
  getProductById,
  getRelatedProducts,
  recordRecentlyViewedProduct,
} from "../../services/productService";
import { getActivePromotions } from "../../services/promotionService";
import { getAllTiers } from "../../services/tierService";
import {
  collectVoucher,
  getAvailableVouchers,
  getMyVouchers,
} from "../../services/voucherService";
import "./ProductDetail.css";

const getVariantAttrByName = (variant, attrName) => {
  const attrs = variant?.attributes || [];
  return attrs.find((a) => a.name === attrName)?.value || null;
};

const getEffectiveVariantPrice = (variant, fallback = 0) => {
  const rawPrice = Number(variant?.price) || 0;
  const rawDiscounted = Number(variant?.discountedPrice);
  if (rawDiscounted > 0 && rawDiscounted < rawPrice) {
    return rawDiscounted;
  }
  return rawPrice || fallback;
};

const buildSpecChips = (specs = []) =>
  specs
    .slice(0, 2)
    .map((s) => {
      const firstLine = String(s.value || "").split("\n")[0].trim();
      if (!firstLine) return "";
      return firstLine.length > 26
        ? `${firstLine.slice(0, 25).trim()}…`
        : firstLine;
    })
    .filter(Boolean);

export default function ProductDetail() {
  const { productId } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { showSuccess, showError } = useNotification();

  const [apiProduct, setApiProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [activePromotions, setActivePromotions] = useState([]);
  const [availableVouchers, setAvailableVouchers] = useState([]);
  const [collectedCodes, setCollectedCodes] = useState({});
  const [collectingCode, setCollectingCode] = useState(null);
  const [tiers, setTiers] = useState([]);

  const [selectedAttrs, setSelectedAttrs] = useState({});
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [likedIds, setLikedIds] = useState({});

  // Ref for sticky bar observer
  const buyActionsRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      let loadedProduct = null;
      if (productId) {
        try {
          const data = await getProductById(productId);
          if (active && data) {
            loadedProduct = data;
            recordRecentlyViewedProduct(data.id);
            setApiProduct(data);
            setActiveImageIdx(0);
            setDescExpanded(false);
          }
        } catch {
          // Sẽ fallback lấy sản phẩm đầu tiên từ danh sách thực tế bên dưới
        }
      }

      try {
        if (!loadedProduct) {
          const all = await getAllProducts();
          if (active && Array.isArray(all) && all.length > 0) {
            loadedProduct = all[0];
            recordRecentlyViewedProduct(loadedProduct.id);
            setApiProduct(all[0]);
            setActiveImageIdx(0);
            setDescExpanded(false);
          }
        }

        const targetId = loadedProduct?.id || productId;
        const relatedList = targetId
          ? await getRelatedProducts(targetId, 4)
          : [];

        if (active && Array.isArray(relatedList) && relatedList.length > 0) {
          const mapped = relatedList.map((p, index) => {
            const firstVariant = p.variants?.[0];
            const rawPrice = Number(firstVariant?.price) || 0;
            const rawDiscounted = Number(firstVariant?.discountedPrice);
            const hasPromo = rawDiscounted > 0 && rawDiscounted < rawPrice;
            const price = hasPromo ? rawDiscounted : rawPrice;
            const oldPrice = hasPromo ? rawPrice : null;
            const discountPercent =
              hasPromo && rawPrice > 0
                ? Math.round(((rawPrice - rawDiscounted) / rawPrice) * 100)
                : 0;
            const inStock = (p.variants || []).some(
              (v) => Number(v.stock) > 0
            );
            return {
              id: p.id,
              brandName: (p.brand?.name || "").toUpperCase(),
              name: p.name,
              price,
              oldPrice,
              discountPercent,
              specChips: buildSpecChips(p.specifications || []),
              inStock,
              image: resolveProductImage(p, index),
            };
          });
          setRelatedProducts(mapped);
        } else if (active) {
          setRelatedProducts([]);
        }
      } catch {
        if (active) setRelatedProducts([]);
      }
    };

    loadProduct();
    window.scrollTo(0, 0);
    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([getActivePromotions(), getAvailableVouchers()]).then(
      ([promoRes, voucherRes]) => {
        if (!active) return;
        if (promoRes.status === "fulfilled" && Array.isArray(promoRes.value)) {
          setActivePromotions(promoRes.value);
        }
        if (
          voucherRes.status === "fulfilled" &&
          Array.isArray(voucherRes.value)
        ) {
          setAvailableVouchers(
            voucherRes.value.filter(
              (v) => v.valid !== false && v.isActive !== false
            )
          );
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setTiers([]);
      setCollectedCodes({});
      return undefined;
    }

    let active = true;
    Promise.allSettled([getAllTiers(), getMyVouchers()]).then(
      ([tiersRes, myVouchersRes]) => {
        if (!active) return;
        if (tiersRes.status === "fulfilled" && Array.isArray(tiersRes.value)) {
          setTiers(tiersRes.value);
        }
        if (
          myVouchersRes.status === "fulfilled" &&
          Array.isArray(myVouchersRes.value)
        ) {
          const map = {};
          myVouchersRes.value.forEach((v) => {
            if (v?.code) map[v.code] = true;
          });
          setCollectedCodes(map);
        }
      }
    );
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const productView = useMemo(() => buildProductView(apiProduct), [apiProduct]);

  // Khởi tạo map thuộc tính mặc định theo variant đầu tiên của sản phẩm
  useEffect(() => {
    const firstVariant = productView.variants?.[0];
    const initAttrs = {};
    (firstVariant?.attributes || []).forEach((attr) => {
      if (attr?.name && attr?.value) {
        initAttrs[attr.name] = attr.value;
      }
    });
    (productView.attributeGroups || []).forEach((group) => {
      if (!initAttrs[group.name] && group.options?.[0]?.name) {
        initAttrs[group.name] = group.options[0].name;
      }
    });
    setSelectedAttrs(initAttrs);
    setSelectedVariantId(firstVariant?.id || null);
  }, [productView]);

  // Tìm đúng variant khớp với variant được chọn trực tiếp hoặc tất cả thuộc tính đang chọn
  const matchedVariant = useMemo(() => {
    const variants = productView.variants || [];
    if (variants.length === 0) return null;

    if (selectedVariantId) {
      const directMatch = variants.find(
        (v) => String(v.id) === String(selectedVariantId)
      );
      if (directMatch) return directMatch;
    }

    const attrEntries = Object.entries(selectedAttrs).filter(([, val]) =>
      Boolean(val)
    );
    if (attrEntries.length === 0) return variants[0];

    const exactMatch = variants.find((v) =>
      attrEntries.every(([name, val]) => {
        const vVal = getVariantAttrByName(v, name);
        return !vVal || vVal === val;
      })
    );
    if (exactMatch) return exactMatch;

    let bestVariant = variants[0];
    let bestScore = -1;
    variants.forEach((v) => {
      const score = attrEntries.reduce(
        (acc, [name, val]) =>
          getVariantAttrByName(v, name) === val ? acc + 1 : acc,
        0
      );
      if (score > bestScore) {
        bestScore = score;
        bestVariant = v;
      }
    });

    return bestVariant;
  }, [productView.variants, selectedAttrs, selectedVariantId]);

  // Reset số lượng về 1 khi đổi biến thể
  useEffect(() => {
    setQuantity(1);
  }, [matchedVariant?.id]);

  // Theo dõi cụm nút mua hàng để bật/tắt Sticky Buy Bar ở đáy màn hình
  useEffect(() => {
    const targetEl = buyActionsRef.current;
    if (!targetEl || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(
          !entry.isIntersecting && entry.boundingClientRect.bottom < 0
        );
      },
      { threshold: 0 }
    );

    observer.observe(targetEl);
    return () => observer.disconnect();
  }, [productView.id]);

  const originalPrice = Number(matchedVariant?.price) || productView.price || 0;
  const currentPrice = getEffectiveVariantPrice(matchedVariant, originalPrice);
  const discountPercent =
    originalPrice > currentPrice
      ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
      : 0;

  const maxStock =
    matchedVariant?.stock != null ? Number(matchedVariant.stock) : null;
  const isOutOfStock = Boolean(matchedVariant) && maxStock <= 0;

  const selectedVersion = useMemo(() => {
    const entry = Object.entries(selectedAttrs).find(([name]) => {
      const lower = name.toLowerCase();
      return lower.includes("phiên bản") || lower === "phien ban";
    });
    return entry?.[1] || null;
  }, [selectedAttrs]);

  const selectedColor = useMemo(() => {
    const entry = Object.entries(selectedAttrs).find(([name]) =>
      name.toLowerCase().includes("màu")
    );
    return entry?.[1] || null;
  }, [selectedAttrs]);

  const stickyVariantLabel = useMemo(() => {
    const values = Object.values(selectedAttrs).filter(Boolean);
    if (values.length > 0) return values.join(" · ");
    return matchedVariant?.sku ? `SKU: ${matchedVariant.sku}` : "";
  }, [selectedAttrs, matchedVariant?.sku]);

  const tierInfo = useMemo(() => {
    if (!isAuthenticated) {
      return {
        isAuthenticated: false,
        tierName: "",
        discountRate: 0,
        discountAmount: 0,
        maxDiscountRate: 0,
      };
    }

    const userTierName = user?.tierName || "";
    const matchedTier = tiers.find(
      (t) =>
        t.tierName &&
        userTierName &&
        t.tierName.toLowerCase() === userTierName.toLowerCase()
    );
    const discountRate = Number(matchedTier?.discountRate) || 0;
    const discountAmount = Math.round((currentPrice * discountRate) / 100);
    const maxDiscountRate = tiers.reduce(
      (max, t) => Math.max(max, Number(t.discountRate) || 0),
      0
    );

    return {
      isAuthenticated: true,
      tierName: userTierName,
      discountRate,
      discountAmount,
      maxDiscountRate,
    };
  }, [isAuthenticated, user?.tierName, tiers, currentPrice]);

  const matchingPromotions = useMemo(() => {
    const productVariantIds = new Set(
      (productView.variants || []).map((v) => String(v.id))
    );
    const selectedId = matchedVariant?.id ? String(matchedVariant.id) : null;

    return activePromotions
      .filter((promo) => promo.active !== false)
      .map((promo) => {
        const items = promo.items || [];
        const matchedItem =
          (selectedId &&
            items.find((it) => String(it.variantId) === selectedId)) ||
          items.find((it) => productVariantIds.has(String(it.variantId)));
        if (!matchedItem) return null;
        return { ...promo, matchedItem };
      })
      .filter(Boolean);
  }, [activePromotions, productView.variants, matchedVariant?.id]);

  const handleCollectVoucher = async (code) => {
    if (!code) return;
    if (!isAuthenticated) {
      showError("Vui lòng đăng nhập để lưu mã giảm giá!");
      return;
    }
    setCollectingCode(code);
    try {
      await collectVoucher(code);
      setCollectedCodes((prev) => ({ ...prev, [code]: true }));
      showSuccess(`Đã lưu mã giảm giá ${code}!`);
    } catch (err) {
      showError(err?.message || "Không thể lưu mã giảm giá.");
    } finally {
      setCollectingCode(null);
    }
  };

  const handleSelectVariant = (variant) => {
    if (!variant) return;
    setSelectedVariantId(variant.id);
    const syncedAttrs = {};
    (variant.attributes || []).forEach((a) => {
      if (a?.name && a?.value) {
        syncedAttrs[a.name] = a.value;
      }
    });
    setSelectedAttrs(syncedAttrs);

    if (variant.imageUrl) {
      const imgIdx = (productView.images || []).findIndex(
        (img) => img === variant.imageUrl
      );
      if (imgIdx >= 0) {
        setActiveImageIdx(imgIdx);
      }
    }
  };

  const handleSelectAttr = (attrName, attrValue, idx) => {
    setSelectedVariantId(null);
    const nextAttrs = { ...selectedAttrs, [attrName]: attrValue };
    const variants = productView.variants || [];
    const entries = Object.entries(nextAttrs).filter(([, v]) => Boolean(v));
    const hasExactCombo = variants.some((v) =>
      entries.every(([k, val]) => getVariantAttrByName(v, k) === val)
    );

    if (!hasExactCombo) {
      const firstMatching = variants.find(
        (v) => getVariantAttrByName(v, attrName) === attrValue
      );
      if (firstMatching) {
        const syncedAttrs = {};
        (firstMatching.attributes || []).forEach((a) => {
          if (a?.name && a?.value) {
            syncedAttrs[a.name] = a.value;
          }
        });
        setSelectedAttrs(syncedAttrs);
      } else {
        setSelectedAttrs(nextAttrs);
      }
    } else {
      setSelectedAttrs(nextAttrs);
    }

    if (
      attrName.toLowerCase().includes("màu") &&
      idx !== undefined &&
      idx < productView.images.length
    ) {
      setActiveImageIdx(idx);
    }
  };

  const getPriceForAttr = (attrName, attrValue) => {
    const variants = productView.variants || [];
    const otherEntries = Object.entries(selectedAttrs).filter(
      ([k, val]) => k !== attrName && Boolean(val)
    );
    const combo =
      variants.find(
        (v) =>
          getVariantAttrByName(v, attrName) === attrValue &&
          otherEntries.every(([k, val]) => getVariantAttrByName(v, k) === val)
      ) ||
      variants.find((v) => getVariantAttrByName(v, attrName) === attrValue);
    return getEffectiveVariantPrice(combo, currentPrice);
  };

  const requireAuthOrRun = (callback) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    callback();
  };

  const handleGoToAuth = (targetPath) => {
    const returnUrl = `${location.pathname}${location.search || ""}`;
    try {
      sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, returnUrl);
    } catch {
      // Ignore storage error
    }
    setShowAuthModal(false);
    navigate(targetPath, {
      state: { from: location },
    });
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    requireAuthOrRun(async () => {
      try {
        await dispatch(
          addItemToCart({
            product: productView,
            variant: matchedVariant,
            selectedVersion,
            selectedColor,
            price: currentPrice,
            quantity,
          })
        ).unwrap();
        showSuccess(`Đã thêm ${quantity} sản phẩm vào giỏ hàng!`);
      } catch (err) {
        showError(err?.message || "Không thể thêm sản phẩm vào giỏ hàng!");
      }
    });
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    requireAuthOrRun(async () => {
      try {
        const result = await dispatch(
          addItemToCart({
            product: productView,
            variant: matchedVariant,
            selectedVersion,
            selectedColor,
            price: currentPrice,
            quantity,
          })
        ).unwrap();

        const targetVariantId = result?.addedVariantId || matchedVariant?.id;

        navigate("/cart", {
          state: { autoSelectVariantId: String(targetVariantId) },
        });
      } catch (err) {
        showError(err?.message || "Không thể thêm sản phẩm vào giỏ hàng!");
      }
    });
  };

  const toggleLike = (id) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const hasLongDescription = (productView.description || "").length > 320;

  return (
    <div className="pdp-page">
      <ProductBreadcrumb breadcrumbs={productView.breadcrumbs} />

      <div className="container pdp-main">
        {/* ========== 2-COLUMN LAYOUT ========== */}
        <div className="pdp-two-col">
          {/* ---------- LEFT COLUMN ---------- */}
          <div className="pdp-col-left">
            <ProductGallery
              name={productView.name}
              subtitle={productView.subtitle}
              images={productView.images}
              activeImageIdx={activeImageIdx}
              onSelectImage={setActiveImageIdx}
              isLiked={Boolean(likedIds.main)}
              onToggleLike={() => toggleLike("main")}
            />

            {productView.name && (
              <ProductCommitments brandName={productView.brandName} />
            )}

            {productView.description ? (
              <div className="pdp-section-block">
                <h2 className="pdp-section-heading">Mô tả sản phẩm</h2>
                <div
                  className={`pdp-description-card ${
                    hasLongDescription && !descExpanded ? "is-collapsed" : ""
                  }`}
                >
                  {productView.description}
                </div>
                {hasLongDescription && (
                  <div className="pdp-desc-toggle-wrap">
                    <button
                      type="button"
                      className="pdp-desc-toggle-btn"
                      onClick={() => setDescExpanded((prev) => !prev)}
                    >
                      {descExpanded ? "Thu gọn nội dung ∧" : "Xem thêm nội dung ∨"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              productView.name && (
                <div className="pdp-section-block">
                  <h2 className="pdp-section-heading">Tổng quan sản phẩm</h2>
                  <div className="pdp-description-card">
                    <p className="pdp-overview-intro">
                      <strong>{productView.name}</strong> thuộc danh mục{" "}
                      <strong>
                        {productView.categoryName || "Sản phẩm công nghệ"}
                      </strong>
                      , phân phối chính hãng thương hiệu{" "}
                      <strong>{productView.brandName}</strong> tại PTechStore.
                    </p>
                    {productView.specifications.length > 0 && (
                      <ul className="pdp-overview-list">
                        {productView.specifications.slice(0, 5).map((s, idx) => (
                          <li key={idx}>
                            <strong>{s.name}:</strong>{" "}
                            {String(s.value || "").split("\n")[0]}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )
            )}

            <ProductSpecifications specifications={productView.specifications} />
          </div>

          {/* ---------- RIGHT COLUMN ---------- */}
          <div className="pdp-col-right">
            <ProductPurchasePanel
              currentPrice={currentPrice}
              originalPrice={originalPrice}
              discountPercent={discountPercent}
              selectedVariant={matchedVariant}
              variants={productView.variants}
              fallbackImage={productView.images?.[0]}
              onSelectVariant={handleSelectVariant}
              tierInfo={tierInfo}
              attributeGroups={productView.attributeGroups}
              selectedAttrs={selectedAttrs}
              onSelectAttr={handleSelectAttr}
              getPriceForAttr={getPriceForAttr}
            />
            <ProductPromotions
              activePromotions={matchingPromotions}
              availableVouchers={availableVouchers}
              collectedCodes={collectedCodes}
              collectingCode={collectingCode}
              onCollectVoucher={handleCollectVoucher}
            />
            <div ref={buyActionsRef}>
              <ProductPreOrderForm
                quantity={quantity}
                onChangeQuantity={setQuantity}
                maxStock={maxStock}
                isOutOfStock={isOutOfStock}
                onBuyNow={handleBuyNow}
                onAddToCart={handleAddToCart}
                showAuthModal={showAuthModal}
                onCloseAuthModal={() => setShowAuthModal(false)}
                onGoToAuth={handleGoToAuth}
              />
            </div>
            <ProductStoreAndPaymentInfo currentPrice={currentPrice} />
          </div>
        </div>

        {/* ========== FULL-WIDTH BOTTOM SECTIONS ========== */}
        <RelatedProductsSection
          relatedProducts={relatedProducts}
          likedIds={likedIds}
          onToggleLike={toggleLike}
        />
        <ProductReviewsSection
          productId={productView.id}
          productName={productView.name}
          isAuthenticated={isAuthenticated}
          onRequireAuth={() => setShowAuthModal(true)}
          onNotifySuccess={showSuccess}
          onNotifyError={showError}
        />
        <ProductQaSection
          productId={productView.id}
          isAuthenticated={isAuthenticated}
          onRequireAuth={() => setShowAuthModal(true)}
          onNotifySuccess={showSuccess}
          onNotifyError={showError}
        />
      </div>

      <ProductStickyBar
        visible={showStickyBar}
        name={productView.name}
        image={productView.images?.[0]}
        variantLabel={stickyVariantLabel}
        currentPrice={currentPrice}
        originalPrice={originalPrice}
        isOutOfStock={isOutOfStock}
        onBuyNow={handleBuyNow}
        onAddToCart={handleAddToCart}
      />
    </div>
  );
}
