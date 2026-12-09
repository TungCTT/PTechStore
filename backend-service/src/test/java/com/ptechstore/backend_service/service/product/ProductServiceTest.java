package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.common.type.ProductStatus;
import com.ptechstore.backend_service.dto.request.ProductCreationRequest;
import com.ptechstore.backend_service.dto.request.ProductUpdateRequest;
import com.ptechstore.backend_service.dto.response.ProductResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.*;
import com.ptechstore.backend_service.repository.*;
import com.ptechstore.backend_service.service.promotion.IPromotionService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock ProductRepository productRepository;
    @Mock BrandRepository brandRepository;
    @Mock CategoryRepository categoryRepository;
    @Mock ProductVariantRepository productVariantRepository;
    @Mock ProductImageRepository productImageRepository;
    @Mock ProductReviewRepository productReviewRepository;
    @Mock ProductSpecificationRepository specificationRepository;
    @Mock VariantAttributeRepository attributeRepository;
    @Mock IPromotionService promotionService;
    @Mock ProductSearchService productSearchService;

    @InjectMocks ProductService productService;

    private Product buildProduct(String id, String name) {
        Brand brand = new Brand();
        brand.setId("b-1");
        brand.setName("ASUS");
        brand.setSlug("asus");
        brand.setLogoUrl("https://logo/asus.png");

        Category cat = new Category();
        cat.setId("c-1");
        cat.setName("Laptop");
        cat.setSlug("laptop");

        Product p = new Product();
        p.setId(id);
        p.setName(name);
        p.setDescription("Gaming laptop");
        p.setStatus(ProductStatus.ACTIVE);
        p.setBrand(brand);
        p.setCategory(cat);
        return p;
    }

    private void stubFullHydration(Product product) {
        ProductVariant variant = new ProductVariant();
        variant.setId("v-1");
        variant.setProduct(product);
        variant.setSku("SKU-1");
        variant.setPrice(new BigDecimal("25000000"));
        variant.setStock(10);
        variant.setImageUrl("https://img/v1.png");

        VariantAttribute attr = new VariantAttribute();
        attr.setId("a-1");
        attr.setProductVariant(variant);
        attr.setName("RAM");
        attr.setValue("16GB");

        ProductImage img = new ProductImage();
        img.setId("img-1");
        img.setProduct(product);
        img.setUrl("https://img/p1.png");

        ProductSpecification spec = new ProductSpecification();
        spec.setId("sp-1");
        spec.setProduct(product);
        spec.setName("CPU");
        spec.setValue("Core i7");
        spec.setGroupName("Hiệu năng");

        when(productVariantRepository.findAllByProduct_IdIn(anySet())).thenReturn(List.of(variant));
        when(attributeRepository.findAllByProductVariant_IdIn(anySet())).thenReturn(List.of(attr));
        when(productImageRepository.findAllByProduct_IdIn(anySet())).thenReturn(List.of(img));
        when(specificationRepository.findAllByProduct_IdIn(anySet())).thenReturn(List.of(spec));
        when(productReviewRepository.findRatingStatsByProduct())
                .thenReturn(Collections.singletonList(new Object[]{product.getId(), 4.66, 3L}));
        when(promotionService.calculateDiscountedPrices(anyList()))
                .thenReturn(Map.of("v-1", new BigDecimal("22500000")));
    }

    @Test
    void create_validRequest_savesAndIndexesAndHydrates() {
        Product p = buildProduct("p-1", "ASUS ROG Strix");
        ProductCreationRequest req = ProductCreationRequest.builder()
                .name("ASUS ROG Strix")
                .description("Gaming laptop")
                .categoryId("c-1")
                .brandId("b-1")
                .build();

        when(productRepository.existsByName("ASUS ROG Strix")).thenReturn(false);
        when(categoryRepository.findById("c-1")).thenReturn(Optional.of(p.getCategory()));
        when(brandRepository.findById("b-1")).thenReturn(Optional.of(p.getBrand()));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> {
            Product saved = inv.getArgument(0);
            saved.setId("p-1");
            return saved;
        });
        stubFullHydration(p);

        ProductResponse res = productService.create(req);

        assertEquals("p-1", res.getId());
        assertEquals(ProductStatus.ACTIVE, res.getStatus());
        assertEquals(1, res.getVariants().size());
        assertEquals(new BigDecimal("22500000"), res.getVariants().get(0).getDiscountedPrice());
        assertEquals(4.7, res.getAverageRating());
        assertEquals(3L, res.getReviewCount());
        verify(productSearchService).indexProductQuietly(any(Product.class));
    }

    @Test
    void create_duplicateNameOrMissingRelation_throwsExpectedError() {
        ProductCreationRequest req = ProductCreationRequest.builder()
                .name("Dup")
                .categoryId("c-1")
                .brandId("b-1")
                .build();

        when(productRepository.existsByName("Dup")).thenReturn(true);
        assertEquals(ErrorCode.PRODUCT_EXISTED,
                assertThrows(AppException.class, () -> productService.create(req)).getErrorCode());

        when(productRepository.existsByName("Dup")).thenReturn(false);
        when(categoryRepository.findById("c-1")).thenReturn(Optional.empty());
        assertEquals(ErrorCode.CATEGORY_NOT_EXISTED,
                assertThrows(AppException.class, () -> productService.create(req)).getErrorCode());

        Category cat = new Category();
        cat.setId("c-1");
        when(categoryRepository.findById("c-1")).thenReturn(Optional.of(cat));
        when(brandRepository.findById("b-1")).thenReturn(Optional.empty());
        assertEquals(ErrorCode.BRAND_NOT_EXISTED,
                assertThrows(AppException.class, () -> productService.create(req)).getErrorCode());
    }

    @Test
    void getByIdAndGetAll_coverActiveAdminAndEmptyList() {
        Product p = buildProduct("p-1", "Laptop A");
        when(productRepository.findByIdAndStatus("p-1", ProductStatus.ACTIVE)).thenReturn(Optional.of(p));
        when(productRepository.findById("p-1")).thenReturn(Optional.of(p));
        when(productRepository.findAllByStatus(ProductStatus.ACTIVE)).thenReturn(List.of(p));
        when(productRepository.findAll()).thenReturn(List.of());
        stubFullHydration(p);

        assertEquals("p-1", productService.getById("p-1").getId());
        assertEquals("p-1", productService.getByIdForAdmin("p-1").getId());
        assertEquals(1, productService.getAll().size());
        assertTrue(productService.getAllForAdmin().isEmpty());

        when(productRepository.findByIdAndStatus("missing", ProductStatus.ACTIVE)).thenReturn(Optional.empty());
        assertEquals(ErrorCode.PRODUCT_NOT_EXISTED,
                assertThrows(AppException.class, () -> productService.getById("missing")).getErrorCode());

        when(productRepository.findById("missing")).thenReturn(Optional.empty());
        assertEquals(ErrorCode.PRODUCT_NOT_EXISTED,
                assertThrows(AppException.class, () -> productService.getByIdForAdmin("missing")).getErrorCode());
    }

    @Test
    void searchAndFilterByPrice_coverAscDescAndKeywordNormalization() {
        Product p = buildProduct("p-1", "MacBook Pro");
        Pageable pageable = PageRequest.of(0, 10);
        when(productRepository.search(eq(ProductStatus.ACTIVE), eq("%macbook%"), eq("c-1"), isNull(), eq(pageable)))
                .thenReturn(new PageImpl<>(List.of(p), pageable, 1));
        when(productRepository.filterByPriceDesc(eq(ProductStatus.ACTIVE), eq("%"), isNull(), eq("b-1"),
                any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(p), pageable, 1));
        when(productRepository.filterByPriceAsc(eq(ProductStatus.ACTIVE), eq("%pro%"), isNull(), isNull(),
                isNull(), isNull(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(p), pageable, 1));
        stubFullHydration(p);

        Page<ProductResponse> searched = productService.search(" MacBook ", " c-1 ", "   ", pageable);
        assertEquals(1, searched.getTotalElements());

        Page<ProductResponse> desc = productService.filterByPrice(
                " ", null, "b-1", new BigDecimal("10000000"), new BigDecimal("50000000"), "desc", 0, 10);
        assertEquals(1, desc.getTotalElements());

        Page<ProductResponse> asc = productService.filterByPrice(
                "Pro", "", "", null, null, "asc", -1, 0);
        assertEquals(1, asc.getTotalElements());
    }

    @Test
    void updateAndDelete_coverSuccessDuplicateAndSoftDelete() {
        Product p = buildProduct("p-1", "Old Name");
        ProductUpdateRequest req = ProductUpdateRequest.builder()
                .name("New Name")
                .description("New desc")
                .status(ProductStatus.ACTIVE)
                .categoryId("c-1")
                .brandId("b-1")
                .build();

        when(productRepository.findById("p-1")).thenReturn(Optional.of(p));
        when(productRepository.existsByNameAndIdNot("New Name", "p-1")).thenReturn(true);
        assertEquals(ErrorCode.PRODUCT_EXISTED,
                assertThrows(AppException.class, () -> productService.update("p-1", req)).getErrorCode());

        when(productRepository.existsByNameAndIdNot("New Name", "p-1")).thenReturn(false);
        when(categoryRepository.findById("c-1")).thenReturn(Optional.of(p.getCategory()));
        when(brandRepository.findById("b-1")).thenReturn(Optional.of(p.getBrand()));
        when(productRepository.save(p)).thenReturn(p);
        stubFullHydration(p);

        ProductResponse updated = productService.update("p-1", req);
        assertEquals("New Name", updated.getName());
        verify(productSearchService).indexProductQuietly(p);

        productService.delete("p-1");
        assertEquals(ProductStatus.INACTIVE, p.getStatus());
        verify(productSearchService).deleteProductQuietly("p-1");
    }
}
