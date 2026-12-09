package com.ptechstore.backend_service.service.promotion;

import com.ptechstore.backend_service.common.type.DiscountType;
import com.ptechstore.backend_service.dto.request.PromotionItemRequest;
import com.ptechstore.backend_service.dto.request.PromotionRequest;
import com.ptechstore.backend_service.dto.response.PromotionResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.model.Promotion;
import com.ptechstore.backend_service.model.PromotionItem;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.repository.PromotionItemRepository;
import com.ptechstore.backend_service.repository.PromotionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PromotionServiceTest {

    @Mock
    private PromotionRepository promotionRepository;
    @Mock
    private PromotionItemRepository promotionItemRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;

    private PromotionService promotionService;

    @BeforeEach
    void setUp() {
        promotionService = new PromotionService(
                promotionRepository,
                promotionItemRepository,
                productVariantRepository
        );
    }

    private ProductVariant buildVariant(String id, String price) {
        Product p = new Product();
        p.setId("prod-1");
        p.setName("Laptop Gaming");

        ProductVariant variant = new ProductVariant();
        variant.setId(id);
        variant.setSku("SKU-" + id);
        variant.setPrice(new BigDecimal(price));
        variant.setProduct(p);
        return variant;
    }

    private PromotionItem buildPromoItem(ProductVariant variant, DiscountType type, String value) {
        PromotionItem item = new PromotionItem();
        item.setId("pi-1");
        item.setProductVariant(variant);
        item.setType(type);
        item.setValue(new BigDecimal(value));
        return item;
    }

    private Promotion buildPromotion(String id, String name) {
        Promotion p = new Promotion();
        p.setId(id);
        p.setName(name);
        p.setStartDate(LocalDate.now().minusDays(1));
        p.setEndDate(LocalDate.now().plusDays(10));
        return p;
    }

    @Test
    void create_update_delete_andQueries_workEndToEnd() {
        ProductVariant variant = buildVariant("v-1", "20000000");
        PromotionRequest req = PromotionRequest.builder()
                .name("Flash Sale")
                .description("Giam sau")
                .startDate(LocalDate.now())
                .endDate(LocalDate.now().plusDays(7))
                .items(List.of(PromotionItemRequest.builder()
                        .variantId("v-1")
                        .type(DiscountType.PERCENTAGE)
                        .value(new BigDecimal("10"))
                        .build()))
                .build();

        when(promotionRepository.existsByName("Flash Sale")).thenReturn(false);
        when(promotionRepository.save(any(Promotion.class))).thenAnswer(inv -> {
            Promotion p = inv.getArgument(0);
            if (p.getId() == null) p.setId("promo-1");
            return p;
        });
        when(productVariantRepository.findById("v-1")).thenReturn(Optional.of(variant));
        when(promotionItemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

        PromotionResponse created = promotionService.create(req);
        assertEquals("promo-1", created.getId());
        assertEquals(1, created.getItems().size());
        assertEquals(0, new BigDecimal("18000000").compareTo(created.getItems().get(0).getDiscountedPrice()));

        Promotion stored = buildPromotion("promo-1", "Flash Sale");
        PromotionItem existingItem = buildPromoItem(variant, DiscountType.PERCENTAGE, "10");
        existingItem.setPromotion(stored);
        when(promotionRepository.findById("promo-1")).thenReturn(Optional.of(stored));
        when(promotionRepository.existsByNameAndIdNot("Flash Sale", "promo-1")).thenReturn(false);
        when(promotionItemRepository.findAllByPromotion_Id("promo-1")).thenReturn(List.of(existingItem));

        PromotionResponse updated = promotionService.update("promo-1", req);
        assertEquals("promo-1", updated.getId());
        verify(promotionItemRepository).deleteAll(List.of(existingItem));

        when(promotionRepository.findAll()).thenReturn(List.of(stored));
        when(promotionRepository.findAllActivePromotions(any(LocalDate.class))).thenReturn(List.of(stored));
        assertEquals(1, promotionService.getAll().size());
        assertEquals(1, promotionService.getActivePromotions().size());
        assertEquals("promo-1", promotionService.getById("promo-1").getId());

        promotionService.delete("promo-1");
        verify(promotionRepository).delete(stored);
    }

    @Test
    void calculateDiscountedPrice_whenNoActivePromotion_returnsOriginalPrice() {
        ProductVariant variant = buildVariant("v-1", "20000000");
        when(promotionItemRepository.findActivePromotionsByVariantId(eq("v-1"), any(LocalDate.class)))
                .thenReturn(List.of());

        BigDecimal result = promotionService.calculateDiscountedPrice(variant);

        assertEquals(0, new BigDecimal("20000000").compareTo(result));
    }

    @Test
    void calculateDiscountedPrice_withMultiplePromotions_selectsLowestBestPrice() {
        ProductVariant variant = buildVariant("v-1", "20000000");
        PromotionItem pct10 = buildPromoItem(variant, DiscountType.PERCENTAGE, "10");
        PromotionItem fixed3M = buildPromoItem(variant, DiscountType.FIXED, "3000000");
        when(promotionItemRepository.findActivePromotionsByVariantId(eq("v-1"), any(LocalDate.class)))
                .thenReturn(List.of(pct10, fixed3M));

        BigDecimal result = promotionService.calculateDiscountedPrice(variant);

        assertEquals(0, new BigDecimal("17000000").compareTo(result));
    }

    @Test
    void calculateDiscountedPrice_fixedDiscountExceedingPrice_floorsAtZero() {
        ProductVariant variant = buildVariant("v-1", "500000");
        PromotionItem fixed1M = buildPromoItem(variant, DiscountType.FIXED, "1000000");
        when(promotionItemRepository.findActivePromotionsByVariantId(eq("v-1"), any(LocalDate.class)))
                .thenReturn(List.of(fixed1M));

        BigDecimal result = promotionService.calculateDiscountedPrice(variant);

        assertEquals(0, BigDecimal.ZERO.compareTo(result));
    }

    @Test
    void calculateDiscountedPrices_batchComputesForMultipleVariants() {
        ProductVariant v1 = buildVariant("v-1", "10000000");
        ProductVariant v2 = buildVariant("v-2", "5000000");
        PromotionItem promoV1 = buildPromoItem(v1, DiscountType.PERCENTAGE, "15");

        when(promotionItemRepository.findActivePromotionsByVariantIds(any(), any(LocalDate.class)))
                .thenReturn(List.of(promoV1));

        Map<String, BigDecimal> prices = promotionService.calculateDiscountedPrices(List.of(v1, v2));

        assertEquals(0, new BigDecimal("8500000").compareTo(prices.get("v-1")));
        assertEquals(0, new BigDecimal("5000000").compareTo(prices.get("v-2")));
        assertTrue(promotionService.calculateDiscountedPrices(List.of()).isEmpty());
    }

    @Test
    void create_rejectsInvalidRequests() {
        PromotionRequest emptyItems = PromotionRequest.builder()
                .name("Empty Sale")
                .startDate(LocalDate.now())
                .endDate(LocalDate.now().plusDays(5))
                .items(List.of())
                .build();
        assertEquals(ErrorCode.PROMOTION_ITEMS_EMPTY,
                assertThrows(AppException.class, () -> promotionService.create(emptyItems)).getErrorCode());

        PromotionRequest badDate = PromotionRequest.builder()
                .name("Invalid Dates Sale")
                .startDate(LocalDate.now().plusDays(5))
                .endDate(LocalDate.now())
                .items(List.of(PromotionItemRequest.builder()
                        .variantId("v-1")
                        .type(DiscountType.PERCENTAGE)
                        .value(new BigDecimal("10"))
                        .build()))
                .build();
        assertEquals(ErrorCode.INVALID_DATE_RANGE,
                assertThrows(AppException.class, () -> promotionService.create(badDate)).getErrorCode());

        PromotionRequest duplicate = PromotionRequest.builder()
                .name("Dup Sale")
                .startDate(LocalDate.now())
                .endDate(LocalDate.now().plusDays(5))
                .items(List.of(PromotionItemRequest.builder()
                        .variantId("v-1")
                        .type(DiscountType.PERCENTAGE)
                        .value(new BigDecimal("10"))
                        .build()))
                .build();
        when(promotionRepository.existsByName("Dup Sale")).thenReturn(true);
        assertEquals(ErrorCode.PROMOTION_EXISTED,
                assertThrows(AppException.class, () -> promotionService.create(duplicate)).getErrorCode());
    }
}
