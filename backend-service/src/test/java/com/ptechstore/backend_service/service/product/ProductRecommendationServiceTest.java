package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.dto.response.*;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.OrderItemRepository;
import com.ptechstore.backend_service.repository.ProductReviewRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductRecommendationServiceTest {

    @Mock IProductService productService;
    @Mock OrderItemRepository orderItemRepository;
    @Mock ProductReviewRepository productReviewRepository;
    @Mock UserRepository userRepository;

    @InjectMocks ProductRecommendationService recommendationService;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private ProductResponse product(String id, String catId, String catName, String brandId,
                                    long price, Long discountedPrice, int stock) {
        ProductVariantResponse v = ProductVariantResponse.builder()
                .id("v-" + id)
                .price(BigDecimal.valueOf(price))
                .discountedPrice(discountedPrice == null ? BigDecimal.valueOf(price) : BigDecimal.valueOf(discountedPrice))
                .stock(stock)
                .build();
        return ProductResponse.builder()
                .id(id)
                .name("Product " + id)
                .category(CategoryResponse.builder().id(catId).name(catName).build())
                .brand(BrandResponse.builder().id(brandId).name("Brand-" + brandId).build())
                .variants(List.of(v))
                .images(List.of(ProductImageResponse.builder().id("i-" + id).url("https://img/" + id).build()))
                .specifications(List.of(ProductSpecificationResponse.builder().id("s-" + id).name("k").value("v").build()))
                .build();
    }

    @Test
    void getRecommended_withUserSignalsAndDiversityCap_ranksExpectedProducts() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("buyer@ptech.vn", null, List.of()));
        User user = new User();
        user.setId("u-1");
        when(userRepository.findByEmail("buyer@ptech.vn")).thenReturn(Optional.of(user));
        when(orderItemRepository.findProductIdsPurchasedByUser("u-1")).thenReturn(List.of("p1"));

        ProductResponse p1 = product("p1", "cat-lap", "Laptop Gaming", "b-asus", 30_000_000, 27_000_000L, 5);
        ProductResponse p2 = product("p2", "cat-lap", "Laptop Gaming", "b-asus", 32_000_000, 30_000_000L, 4);
        ProductResponse p3 = product("p3", "cat-lap", "Laptop Gaming", "b-asus", 29_000_000, null, 3);
        ProductResponse p4 = product("p4", "cat-mouse", "Chuot Gaming Mouse", "b-logi", 1_500_000, 1_200_000L, 10);
        ProductResponse p5 = product("p5", "cat-cpu", "CPU Intel", "b-intel", 10_000_000, null, 0);

        when(productService.getAll()).thenReturn(List.of(p1, p2, p3, p4, p5));
        when(orderItemRepository.findSoldQuantitiesByProduct()).thenReturn(List.<Object[]>of(
                new Object[]{"p2", 10L}, new Object[]{"p4", 5L}
        ));
        when(productReviewRepository.findAverageRatingsByProduct()).thenReturn(List.<Object[]>of(
                new Object[]{"p2", 4.9}, new Object[]{"p4", 4.7}
        ));

        List<ProductResponse> result = recommendationService.getRecommended(List.of("p1", "  "), 5);

        assertEquals(5, result.size());
        // p2 (preferred category + brand + discount + stock + not purchased) should outrank p1 (already purchased)
        assertEquals("p2", result.get(0).getId());
    }

    @Test
    void getRecommendedAndFeatured_emptyCatalog_returnsEmptyList() {
        when(productService.getAll()).thenReturn(List.of());
        assertTrue(recommendationService.getRecommended(List.of(), 8).isEmpty());
        assertTrue(recommendationService.getFeatured(null, 8).isEmpty());
        assertTrue(recommendationService.getRelated("p1", 6).isEmpty());
    }

    @Test
    void getFeatured_allAndByCategory_scoresAndFilters() {
        ProductResponse p1 = product("p1", "cat-lap", "Laptop", "b-1", 20_000_000, 18_000_000L, 5);
        ProductResponse p2 = product("p2", "cat-vga", "VGA RTX", "b-2", 15_000_000, null, 0);

        when(productService.getAll()).thenReturn(List.of(p1, p2));
        when(orderItemRepository.findSoldQuantitiesByProduct()).thenReturn(List.<Object[]>of(new Object[]{"p1", 8L}));
        when(productReviewRepository.findAverageRatingsByProduct()).thenReturn(List.<Object[]>of(new Object[]{"p1", 5.0}));

        List<ProductResponse> all = recommendationService.getFeatured(null, 5);
        assertEquals(2, all.size());
        assertEquals("p1", all.get(0).getId());

        List<ProductResponse> filtered = recommendationService.getFeatured("cat-vga", 5);
        assertEquals(1, filtered.size());
        assertEquals("p2", filtered.get(0).getId());

        assertTrue(recommendationService.getFeatured("non-existent", 5).isEmpty());
    }

    @Test
    void getRelated_laptopAndPcComponentAndNotFoundFallback() {
        ProductResponse laptop = product("lap1", "cat-lap", "Laptop", "b-asus", 25_000_000, 23_000_000L, 5);
        ProductResponse laptop2 = product("lap2", "cat-lap", "Laptop", "b-asus", 26_000_000, null, 3);
        ProductResponse mouse = product("m1", "cat-mouse", "Mouse Gaming", "b-asus", 2_000_000, 1_800_000L, 10);
        ProductResponse cpu = product("cpu1", "cat-cpu", "CPU", "b-intel", 10_000_000, null, 4);
        ProductResponse ram = product("ram1", "cat-ram", "RAM DDR5", "b-corsair", 6_000_000, null, 6);

        when(productService.getAll()).thenReturn(List.of(laptop, laptop2, mouse, cpu, ram));
        when(orderItemRepository.findSoldQuantitiesByProduct()).thenReturn(List.<Object[]>of(new Object[]{"lap2", 4L}));
        when(productReviewRepository.findAverageRatingsByProduct()).thenReturn(List.<Object[]>of(new Object[]{"lap2", 4.8}));

        List<ProductResponse> relatedToLaptop = recommendationService.getRelated("lap1", 4);
        assertEquals(4, relatedToLaptop.size());
        assertEquals("lap2", relatedToLaptop.get(0).getId());

        List<ProductResponse> relatedToCpu = recommendationService.getRelated("cpu1", 4);
        assertEquals(4, relatedToCpu.size());
        assertEquals("ram1", relatedToCpu.get(0).getId());

        // Target not found falls back to featured
        List<ProductResponse> fallback = recommendationService.getRelated("unknown-id", 3);
        assertEquals(3, fallback.size());
    }
}
