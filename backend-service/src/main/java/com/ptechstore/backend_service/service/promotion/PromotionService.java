package com.ptechstore.backend_service.service.promotion;

import com.ptechstore.backend_service.common.type.DiscountType;
import com.ptechstore.backend_service.dto.request.PromotionItemRequest;
import com.ptechstore.backend_service.dto.request.PromotionRequest;
import com.ptechstore.backend_service.dto.response.PromotionItemResponse;
import com.ptechstore.backend_service.dto.response.PromotionResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.model.Promotion;
import com.ptechstore.backend_service.model.PromotionItem;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.repository.PromotionItemRepository;
import com.ptechstore.backend_service.repository.PromotionRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionService implements IPromotionService {
    PromotionRepository promotionRepository;
    PromotionItemRepository promotionItemRepository;
    ProductVariantRepository productVariantRepository;

    @Override
    @Transactional
    public PromotionResponse create(PromotionRequest request) {
        validatePromotionRequest(request, null);

        Promotion promotion = new Promotion();
        applyRequest(promotion, request);
        Promotion savedPromotion = promotionRepository.save(promotion);

        List<PromotionItem> savedItems = savePromotionItems(savedPromotion, request.getItems());
        return toResponse(savedPromotion, savedItems);
    }

    @Override
    public List<PromotionResponse> getAll() {
        return promotionRepository.findAll().stream()
                .map(p -> toResponse(p, promotionItemRepository.findAllByPromotion_Id(p.getId())))
                .toList();
    }

    @Override
    public List<PromotionResponse> getActivePromotions() {
        LocalDate today = LocalDate.now();
        return promotionRepository.findAllActivePromotions(today).stream()
                .map(p -> toResponse(p, promotionItemRepository.findAllByPromotion_Id(p.getId())))
                .toList();
    }

    @Override
    public PromotionResponse getById(String id) {
        Promotion promotion = findPromotion(id);
        return toResponse(promotion, promotionItemRepository.findAllByPromotion_Id(id));
    }

    @Override
    @Transactional
    public PromotionResponse update(String id, PromotionRequest request) {
        Promotion promotion = findPromotion(id);
        validatePromotionRequest(request, id);

        applyRequest(promotion, request);
        Promotion savedPromotion = promotionRepository.save(promotion);

        List<PromotionItem> existingItems = promotionItemRepository.findAllByPromotion_Id(id);
        if (!existingItems.isEmpty()) {
            promotionItemRepository.deleteAll(existingItems);
            promotionItemRepository.flush();
        }

        List<PromotionItem> savedItems = savePromotionItems(savedPromotion, request.getItems());
        return toResponse(savedPromotion, savedItems);
    }

    @Override
    @Transactional
    public void delete(String id) {
        Promotion promotion = findPromotion(id);
        List<PromotionItem> existingItems = promotionItemRepository.findAllByPromotion_Id(id);
        if (!existingItems.isEmpty())
            promotionItemRepository.deleteAll(existingItems);

        promotionRepository.delete(promotion);
    }

    @Override
    public BigDecimal calculateDiscountedPrice(ProductVariant variant) {
        BigDecimal originalPrice = variant.getPrice();
        if (originalPrice == null)
            return BigDecimal.ZERO;

        List<PromotionItem> activeItems = promotionItemRepository
                .findActivePromotionsByVariantId(variant.getId(), LocalDate.now());

        if (activeItems.isEmpty())
            return originalPrice;

        BigDecimal bestPrice = originalPrice;
        for (PromotionItem item : activeItems) {
            BigDecimal candidate = computeDiscountedPrice(originalPrice, item.getType(), item.getValue());
            if (candidate.compareTo(bestPrice) < 0)
                bestPrice = candidate;
        }
        return bestPrice;
    }

    @Override
    @Transactional(readOnly = true)
    public java.util.Map<String, BigDecimal> calculateDiscountedPrices(java.util.Collection<ProductVariant> variants) {
        if (variants == null || variants.isEmpty()) {
            return java.util.Map.of();
        }

        java.util.Set<String> variantIds = new java.util.HashSet<>();
        for (ProductVariant v : variants) {
            if (v != null && v.getId() != null) {
                variantIds.add(v.getId());
            }
        }
        if (variantIds.isEmpty()) {
            return java.util.Map.of();
        }

        java.util.Map<String, List<PromotionItem>> promoByVariant = new java.util.HashMap<>();
        for (PromotionItem pi : promotionItemRepository.findActivePromotionsByVariantIds(variantIds, LocalDate.now())) {
            if (pi.getProductVariant() != null && pi.getProductVariant().getId() != null) {
                promoByVariant
                        .computeIfAbsent(pi.getProductVariant().getId(), k -> new java.util.ArrayList<>())
                        .add(pi);
            }
        }

        java.util.Map<String, BigDecimal> result = new java.util.HashMap<>(variants.size());
        for (ProductVariant v : variants) {
            if (v == null || v.getId() == null) continue;
            BigDecimal originalPrice = v.getPrice();
            if (originalPrice == null) {
                result.put(v.getId(), BigDecimal.ZERO);
                continue;
            }
            List<PromotionItem> activeItems = promoByVariant.get(v.getId());
            if (activeItems == null || activeItems.isEmpty()) {
                result.put(v.getId(), originalPrice);
                continue;
            }
            BigDecimal bestPrice = originalPrice;
            for (PromotionItem item : activeItems) {
                BigDecimal candidate = computeDiscountedPrice(originalPrice, item.getType(), item.getValue());
                if (candidate.compareTo(bestPrice) < 0) {
                    bestPrice = candidate;
                }
            }
            result.put(v.getId(), bestPrice);
        }
        return result;
    }

    private Promotion findPromotion(String id) {
        return promotionRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PROMOTION_NOT_EXISTED));
    }

    private ProductVariant findVariant(String id) {
        return productVariantRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED));
    }

    private void validatePromotionRequest(PromotionRequest request, String excludeId) {
        if (CollectionUtils.isEmpty(request.getItems()))
            throw new AppException(ErrorCode.PROMOTION_ITEMS_EMPTY);

        if (request.getEndDate().isBefore(request.getStartDate()))
            throw new AppException(ErrorCode.INVALID_DATE_RANGE);

        boolean duplicated = excludeId == null
                ? promotionRepository.existsByName(request.getName())
                : promotionRepository.existsByNameAndIdNot(request.getName(), excludeId);

        if (duplicated)
            throw new AppException(ErrorCode.PROMOTION_EXISTED);
    }

    private void applyRequest(Promotion promotion, PromotionRequest request) {
        promotion.setName(request.getName());
        promotion.setStartDate(request.getStartDate());
        promotion.setEndDate(request.getEndDate());
        promotion.setDescription(request.getDescription());
    }

    private List<PromotionItem> savePromotionItems(
            Promotion promotion,
            List<PromotionItemRequest> itemRequests) {
        Map<String, PromotionItemRequest> uniqueByVariant = new LinkedHashMap<>();
        for (PromotionItemRequest itemReq : itemRequests) {
            uniqueByVariant.put(itemReq.getVariantId(), itemReq);
        }

        List<PromotionItem> entities = new ArrayList<>();
        for (PromotionItemRequest itemReq : uniqueByVariant.values()) {
            ProductVariant variant = findVariant(itemReq.getVariantId());
            validateDiscountValue(itemReq.getType(), itemReq.getValue(), variant.getPrice());

            PromotionItem item = new PromotionItem();
            item.setPromotion(promotion);
            item.setProductVariant(variant);
            item.setType(itemReq.getType());
            item.setValue(itemReq.getValue());
            entities.add(item);
        }

        return promotionItemRepository.saveAll(entities);
    }

    private void validateDiscountValue(DiscountType type, BigDecimal value, BigDecimal originalPrice) {
        if (value == null || value.compareTo(BigDecimal.ZERO) <= 0)
            throw new AppException(ErrorCode.INVALID_DISCOUNT_VALUE);

        if (type == DiscountType.PERCENTAGE && value.compareTo(BigDecimal.valueOf(100)) > 0)
            throw new AppException(ErrorCode.INVALID_DISCOUNT_VALUE);

        if (type == DiscountType.FIXED && originalPrice != null && value.compareTo(originalPrice) > 0)
            throw new AppException(ErrorCode.INVALID_DISCOUNT_VALUE);
    }

    private BigDecimal computeDiscountedPrice(BigDecimal originalPrice, DiscountType type, BigDecimal value) {
        if (originalPrice == null || value == null)
            return BigDecimal.ZERO;

        BigDecimal discounted;
        if (type == DiscountType.PERCENTAGE) {
            BigDecimal discount = originalPrice.multiply(value)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            discounted = originalPrice.subtract(discount);
        } else {
            discounted = originalPrice.subtract(value);
        }

        return discounted.max(BigDecimal.ZERO);
    }

    private boolean isPromotionActive(Promotion promotion) {
        LocalDate today = LocalDate.now();
        return promotion.getStartDate() != null
                && promotion.getEndDate() != null
                && !today.isBefore(promotion.getStartDate())
                && !today.isAfter(promotion.getEndDate());
    }

    private PromotionResponse toResponse(Promotion promotion, List<PromotionItem> items) {
        return PromotionResponse.builder()
                .id(promotion.getId())
                .name(promotion.getName())
                .startDate(promotion.getStartDate())
                .endDate(promotion.getEndDate())
                .description(promotion.getDescription())
                .active(isPromotionActive(promotion))
                .items(items.stream().map(this::toItemResponse).toList())
                .build();
    }

    private PromotionItemResponse toItemResponse(PromotionItem item) {
        ProductVariant variant = item.getProductVariant();
        BigDecimal originalPrice = variant.getPrice();
        BigDecimal discountedPrice = computeDiscountedPrice(originalPrice, item.getType(), item.getValue());

        return PromotionItemResponse.builder()
                .id(item.getId())
                .promotionId(item.getPromotion().getId())
                .variantId(variant.getId())
                .sku(variant.getSku())
                .productName(variant.getProduct().getName())
                .originalPrice(originalPrice)
                .type(item.getType())
                .value(item.getValue())
                .discountedPrice(discountedPrice)
                .build();
    }
}
