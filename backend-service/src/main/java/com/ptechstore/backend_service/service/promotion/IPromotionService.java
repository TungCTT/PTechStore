package com.ptechstore.backend_service.service.promotion;

import com.ptechstore.backend_service.dto.request.PromotionRequest;
import com.ptechstore.backend_service.dto.response.PromotionResponse;
import com.ptechstore.backend_service.model.ProductVariant;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Map;

public interface IPromotionService {
    PromotionResponse create(PromotionRequest request);
    List<PromotionResponse> getAll();
    List<PromotionResponse> getActivePromotions();
    PromotionResponse getById(String id);
    PromotionResponse update(String id, PromotionRequest request);
    void delete(String id);
    BigDecimal calculateDiscountedPrice(ProductVariant variant);
    Map<String, BigDecimal> calculateDiscountedPrices(Collection<ProductVariant> variants);
}
