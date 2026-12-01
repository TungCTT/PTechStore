package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.configuration.CacheConfig;
import com.ptechstore.backend_service.dto.response.ProductResponse;
import com.ptechstore.backend_service.dto.response.ProductVariantResponse;
import com.ptechstore.backend_service.repository.OrderItemRepository;
import com.ptechstore.backend_service.repository.ProductReviewRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductRecommendationService {

    static final Set<String> ACCESSORY_KEYWORDS = Set.of(
            "chuot", "mouse", "ban-phim", "keyboard", "tai-nghe", "headset", "man-hinh", "monitor", "gear"
    );

    IProductService productService;
    OrderItemRepository orderItemRepository;
    ProductReviewRepository productReviewRepository;
    UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<ProductResponse> getRecommended(List<String> recentIds, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 20));
        List<ProductResponse> allProducts = productService.getAll();
        if (allProducts == null || allProducts.isEmpty()) {
            return List.of();
        }

        Map<String, ProductResponse> productById = allProducts.stream()
                .filter(p -> p.getId() != null)
                .collect(Collectors.toMap(ProductResponse::getId, p -> p, (a, b) -> a));

        // 1. Collect user signal: recently viewed IDs + purchased product IDs (if logged in)
        Set<String> recentSet = new LinkedHashSet<>();
        if (recentIds != null) {
            for (String id : recentIds) {
                if (StringUtils.hasText(id)) {
                    recentSet.add(id.trim());
                }
            }
        }

        Set<String> purchasedSet = new HashSet<>();
        String currentUserId = resolveCurrentUserId();
        if (currentUserId != null) {
            purchasedSet.addAll(orderItemRepository.findProductIdsPurchasedByUser(currentUserId));
        }

        Set<String> signalProductIds = new LinkedHashSet<>();
        signalProductIds.addAll(recentSet);
        signalProductIds.addAll(purchasedSet);

        Set<String> preferredCategoryIds = new HashSet<>();
        Set<String> preferredBrandIds = new HashSet<>();
        boolean interestedInLaptopOrPc = false;

        for (String pid : signalProductIds) {
            ProductResponse ref = productById.get(pid);
            if (ref == null) continue;
            if (ref.getCategory() != null) {
                if (ref.getCategory().getId() != null) {
                    preferredCategoryIds.add(ref.getCategory().getId());
                }
                String slug = safeLower(ref.getCategory().getName());
                if (slug.contains("laptop") || slug.contains("cpu") || slug.contains("vga") || slug.contains("mainboard")) {
                    interestedInLaptopOrPc = true;
                }
            }
            if (ref.getBrand() != null && ref.getBrand().getId() != null) {
                preferredBrandIds.add(ref.getBrand().getId());
            }
        }

        // 2. Global signals: sold quantities & approved review ratings
        Map<String, Long> soldMap = new HashMap<>();
        for (Object[] row : orderItemRepository.findSoldQuantitiesByProduct()) {
            if (row != null && row.length >= 2 && row[0] != null && row[1] != null) {
                soldMap.put(String.valueOf(row[0]), ((Number) row[1]).longValue());
            }
        }

        Map<String, Double> ratingMap = new HashMap<>();
        for (Object[] row : productReviewRepository.findAverageRatingsByProduct()) {
            if (row != null && row.length >= 2 && row[0] != null && row[1] != null) {
                ratingMap.put(String.valueOf(row[0]), ((Number) row[1]).doubleValue());
            }
        }

        // 3. Score each candidate product
        boolean boostAccessories = interestedInLaptopOrPc;
        List<ScoredProduct> scored = new ArrayList<>();
        for (ProductResponse p : allProducts) {
            double score = 0.0;
            boolean inStock = hasStock(p);
            if (inStock) {
                score += 20.0;
            }
            if (hasActiveDiscount(p)) {
                score += 15.0;
            }

            long sold = soldMap.getOrDefault(p.getId(), 0L);
            score += Math.min(12.0, sold * 2.0);

            double avgRating = ratingMap.getOrDefault(p.getId(), 0.0);
            score += avgRating * 2.0;

            String catId = p.getCategory() != null ? p.getCategory().getId() : null;
            String brandId = p.getBrand() != null ? p.getBrand().getId() : null;

            if (catId != null && preferredCategoryIds.contains(catId)) {
                score += 40.0;
            }
            if (brandId != null && preferredBrandIds.contains(brandId)) {
                score += 25.0;
            }
            if (boostAccessories && isAccessoryCategory(p)) {
                score += 22.0;
            }

            // Slightly penalize already-purchased or exact recently-viewed items so we suggest fresh items
            if (purchasedSet.contains(p.getId())) {
                score -= 25.0;
            } else if (recentSet.contains(p.getId())) {
                score -= 15.0;
            }

            scored.add(new ScoredProduct(p, score));
        }

        scored.sort((a, b) -> Double.compare(b.score, a.score));

        // 4. Pick top N while ensuring category diversity (max 2 per category on first pass)
        List<ProductResponse> result = new ArrayList<>(safeLimit);
        Set<String> pickedIds = new HashSet<>();
        Map<String, Integer> categoryCounts = new HashMap<>();

        for (ScoredProduct sp : scored) {
            if (result.size() >= safeLimit) break;
            String catKey = sp.product.getCategory() != null && sp.product.getCategory().getId() != null
                    ? sp.product.getCategory().getId()
                    : "other";
            int count = categoryCounts.getOrDefault(catKey, 0);
            if (count >= 2) continue;

            result.add(sp.product);
            pickedIds.add(sp.product.getId());
            categoryCounts.put(catKey, count + 1);
        }

        // Fill remaining slots if diversity cap left room
        if (result.size() < safeLimit) {
            for (ScoredProduct sp : scored) {
                if (result.size() >= safeLimit) break;
                if (pickedIds.add(sp.product.getId())) {
                    result.add(sp.product);
                }
            }
        }

        return result;
    }

    @Transactional(readOnly = true)
    @Cacheable(
            cacheNames = CacheConfig.PRODUCT_FEATURED,
            key = "(#categoryId != null ? #categoryId : 'all') + ':' + #limit"
    )
    public List<ProductResponse> getFeatured(String categoryId, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 20));
        List<ProductResponse> allProducts = productService.getAll();
        if (allProducts == null || allProducts.isEmpty()) {
            return new ArrayList<>();
        }

        List<ProductResponse> candidates = StringUtils.hasText(categoryId)
                ? allProducts.stream()
                        .filter(p -> p.getCategory() != null && categoryId.trim().equals(p.getCategory().getId()))
                        .toList()
                : allProducts;

        if (candidates.isEmpty()) {
            return new ArrayList<>();
        }

        Map<String, Long> soldMap = new HashMap<>();
        for (Object[] row : orderItemRepository.findSoldQuantitiesByProduct()) {
            if (row != null && row.length >= 2 && row[0] != null && row[1] != null) {
                soldMap.put(String.valueOf(row[0]), ((Number) row[1]).longValue());
            }
        }

        Map<String, Double> ratingMap = new HashMap<>();
        for (Object[] row : productReviewRepository.findAverageRatingsByProduct()) {
            if (row != null && row.length >= 2 && row[0] != null && row[1] != null) {
                ratingMap.put(String.valueOf(row[0]), ((Number) row[1]).doubleValue());
            }
        }

        List<ScoredProduct> scored = new ArrayList<>();
        for (ProductResponse p : candidates) {
            double score = 0.0;
            if (hasStock(p)) {
                score += 30.0;
            }
            long sold = soldMap.getOrDefault(p.getId(), 0L);
            score += Math.min(35.0, sold * 5.0);

            double avgRating = ratingMap.getOrDefault(p.getId(), 0.0);
            score += avgRating * 5.0;

            if (hasActiveDiscount(p)) {
                score += 15.0;
            }
            if (p.getImages() != null && !p.getImages().isEmpty()) {
                score += 5.0;
            }
            if (p.getSpecifications() != null && !p.getSpecifications().isEmpty()) {
                score += 5.0;
            }
            scored.add(new ScoredProduct(p, score));
        }

        scored.sort((a, b) -> Double.compare(b.score, a.score));

        return scored.stream()
                .limit(safeLimit)
                .map(ScoredProduct::product)
                .collect(Collectors.toCollection(ArrayList::new));
    }

    @Transactional(readOnly = true)
    @Cacheable(
            cacheNames = CacheConfig.PRODUCT_RELATED,
            key = "#productId + ':' + #limit"
    )
    public List<ProductResponse> getRelated(String productId, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 12));
        List<ProductResponse> allProducts = productService.getAll();
        if (allProducts == null || allProducts.isEmpty()) {
            return new ArrayList<>();
        }

        ProductResponse target = allProducts.stream()
                .filter(p -> productId != null && productId.equals(p.getId()))
                .findFirst()
                .orElse(null);

        if (target == null) {
            return getFeatured(null, safeLimit);
        }

        String targetCatId = target.getCategory() != null ? target.getCategory().getId() : null;
        String targetCatName = target.getCategory() != null ? safeLower(target.getCategory().getName()) : "";
        String targetBrandId = target.getBrand() != null ? target.getBrand().getId() : null;
        double targetPrice = resolveMinPrice(target);

        boolean isPcComponent = isPcComponentCategory(targetCatName);
        boolean isLaptop = targetCatName.contains("laptop");

        Map<String, Long> soldMap = new HashMap<>();
        for (Object[] row : orderItemRepository.findSoldQuantitiesByProduct()) {
            if (row != null && row.length >= 2 && row[0] != null && row[1] != null) {
                soldMap.put(String.valueOf(row[0]), ((Number) row[1]).longValue());
            }
        }

        Map<String, Double> ratingMap = new HashMap<>();
        for (Object[] row : productReviewRepository.findAverageRatingsByProduct()) {
            if (row != null && row.length >= 2 && row[0] != null && row[1] != null) {
                ratingMap.put(String.valueOf(row[0]), ((Number) row[1]).doubleValue());
            }
        }

        List<ScoredProduct> scored = new ArrayList<>();
        for (ProductResponse p : allProducts) {
            if (productId.equals(p.getId())) continue;

            double score = 0.0;
            String catId = p.getCategory() != null ? p.getCategory().getId() : null;
            String catName = p.getCategory() != null ? safeLower(p.getCategory().getName()) : "";
            String brandId = p.getBrand() != null ? p.getBrand().getId() : null;

            boolean sameCategory = targetCatId != null && targetCatId.equals(catId);
            if (sameCategory) {
                score += 55.0;
            } else if (isPcComponent && isPcComponentCategory(catName)) {
                score += 30.0;
            } else if (isLaptop && isAccessoryCategory(p)) {
                score += 28.0;
            }

            if (targetBrandId != null && targetBrandId.equals(brandId)) {
                score += 15.0;
            }

            double pPrice = resolveMinPrice(p);
            if (targetPrice > 0 && pPrice > 0) {
                double ratioDiff = Math.abs(pPrice - targetPrice) / targetPrice;
                if (ratioDiff <= 0.35) {
                    score += 18.0;
                } else if (ratioDiff <= 0.65) {
                    score += 8.0;
                }
            }

            if (hasStock(p)) {
                score += 15.0;
            }
            if (hasActiveDiscount(p)) {
                score += 10.0;
            }
            long sold = soldMap.getOrDefault(p.getId(), 0L);
            score += Math.min(10.0, sold * 2.0);
            score += ratingMap.getOrDefault(p.getId(), 0.0) * 2.0;

            scored.add(new ScoredProduct(p, score));
        }

        scored.sort((a, b) -> Double.compare(b.score, a.score));

        return scored.stream()
                .limit(safeLimit)
                .map(ScoredProduct::product)
                .collect(Collectors.toCollection(ArrayList::new));
    }

    private double resolveMinPrice(ProductResponse p) {
        if (p.getVariants() == null || p.getVariants().isEmpty()) return 0.0;
        double min = Double.MAX_VALUE;
        for (ProductVariantResponse v : p.getVariants()) {
            BigDecimal raw = v.getPrice();
            BigDecimal disc = v.getDiscountedPrice();
            BigDecimal eff = (disc != null && disc.compareTo(BigDecimal.ZERO) > 0 && raw != null && disc.compareTo(raw) < 0)
                    ? disc
                    : raw;
            if (eff != null && eff.doubleValue() > 0 && eff.doubleValue() < min) {
                min = eff.doubleValue();
            }
        }
        return min == Double.MAX_VALUE ? 0.0 : min;
    }

    private boolean isPcComponentCategory(String catName) {
        return catName.contains("cpu")
                || catName.contains("mainboard")
                || catName.contains("vga")
                || catName.contains("card")
                || catName.contains("ram")
                || catName.contains("ssd")
                || catName.contains("ổ cứng")
                || catName.contains("nguồn")
                || catName.contains("psu")
                || catName.contains("tản nhiệt")
                || catName.contains("case")
                || catName.contains("vỏ máy");
    }

    private String resolveCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return null;
        }
        String email = auth.getName();
        if (!StringUtils.hasText(email)) return null;
        return userRepository.findByEmail(email).map(u -> u.getId()).orElse(null);
    }

    private boolean hasStock(ProductResponse p) {
        if (p.getVariants() == null || p.getVariants().isEmpty()) return false;
        for (ProductVariantResponse v : p.getVariants()) {
            if (v.getStock() != null && v.getStock() > 0) return true;
        }
        return false;
    }

    private boolean hasActiveDiscount(ProductResponse p) {
        if (p.getVariants() == null) return false;
        for (ProductVariantResponse v : p.getVariants()) {
            BigDecimal price = v.getPrice();
            BigDecimal disc = v.getDiscountedPrice();
            if (price != null && disc != null && disc.compareTo(BigDecimal.ZERO) > 0 && disc.compareTo(price) < 0) {
                return true;
            }
        }
        return false;
    }

    private boolean isAccessoryCategory(ProductResponse p) {
        if (p.getCategory() == null) return false;
        String name = safeLower(p.getCategory().getName());
        for (String kw : ACCESSORY_KEYWORDS) {
            if (name.contains(kw)) return true;
        }
        return false;
    }

    private String safeLower(String val) {
        return val == null ? "" : val.toLowerCase(Locale.ROOT);
    }

    private record ScoredProduct(ProductResponse product, double score) {}
}
