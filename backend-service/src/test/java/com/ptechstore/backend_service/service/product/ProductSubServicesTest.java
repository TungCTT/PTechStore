package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.dto.request.*;
import com.ptechstore.backend_service.dto.response.*;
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

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductSubServicesTest {

    @Mock ProductVariantRepository productVariantRepository;
    @Mock ProductRepository productRepository;
    @Mock VariantAttributeRepository attributeRepository;
    @Mock ProductImageRepository productImageRepository;
    @Mock ProductSpecificationRepository specificationRepository;
    @Mock IPromotionService promotionService;
    @Mock ProductSearchService productSearchService;

    @InjectMocks ProductVariantService productVariantService;
    @InjectMocks ProductImageService productImageService;
    @InjectMocks ProductSpecificationService productSpecificationService;
    @InjectMocks VariantAttributeService variantAttributeService;

    private Product product() {
        Product p = new Product();
        p.setId("p-1");
        p.setName("Laptop");
        return p;
    }

    private ProductVariant variant(Product p) {
        ProductVariant v = new ProductVariant();
        v.setId("v-1");
        v.setProduct(p);
        v.setSku("SKU-1");
        v.setPrice(new BigDecimal("20000000"));
        v.setStock(5);
        v.setImageUrl("https://img/v1.png");
        return v;
    }

    @Test
    void productVariantService_fullCrudAndStockUpdate() {
        Product p = product();
        ProductVariant v = variant(p);
        VariantAttribute attr = new VariantAttribute();
        attr.setId("a-1");
        attr.setProductVariant(v);
        attr.setName("Color");
        attr.setValue("Black");

        ProductVariantCreationRequest createReq = ProductVariantCreationRequest.builder()
                .sku("SKU-1")
                .price(new BigDecimal("20000000"))
                .stock(5)
                .imageUrl("https://img/v1.png")
                .build();

        when(productVariantRepository.existsBySku("SKU-1")).thenReturn(false);
        when(productRepository.findById("p-1")).thenReturn(Optional.of(p));
        when(productVariantRepository.saveAndFlush(any(ProductVariant.class))).thenAnswer(inv -> {
            ProductVariant saved = inv.getArgument(0);
            if (saved.getId() == null) saved.setId("v-1");
            return saved;
        });
        when(promotionService.calculateDiscountedPrice(any())).thenReturn(new BigDecimal("18000000"));
        when(attributeRepository.findAllByProductVariant_Id("v-1")).thenReturn(List.of(attr));

        ProductVariantResponse created = productVariantService.create("p-1", createReq);
        assertEquals("v-1", created.getId());
        assertEquals(new BigDecimal("18000000"), created.getDiscountedPrice());
        assertEquals(1, created.getAttributes().size());

        // Duplicate SKU on create
        when(productVariantRepository.existsBySku("SKU-1")).thenReturn(true);
        assertEquals(ErrorCode.PRODUCT_VARIANT_EXISTED,
                assertThrows(AppException.class, () -> productVariantService.create("p-1", createReq)).getErrorCode());

        // Get by id & product id
        when(productVariantRepository.findById("v-1")).thenReturn(Optional.of(v));
        when(productVariantRepository.findAllByProduct_Id("p-1")).thenReturn(List.of(v));
        assertEquals("SKU-1", productVariantService.getById("v-1").getSku());
        assertEquals(1, productVariantService.getByProductId("p-1").size());

        // Update success & duplicate SKU
        ProductVariantUpdateRequest updateReq = ProductVariantUpdateRequest.builder()
                .sku("SKU-2").price(new BigDecimal("21000000")).stock(8).imageUrl("https://img/v2.png").build();
        when(productVariantRepository.existsBySkuAndIdNot("SKU-2", "v-1")).thenReturn(false);
        assertEquals("SKU-2", productVariantService.update("v-1", updateReq).getSku());

        when(productVariantRepository.existsBySkuAndIdNot("SKU-2", "v-1")).thenReturn(true);
        assertEquals(ErrorCode.PRODUCT_VARIANT_EXISTED,
                assertThrows(AppException.class, () -> productVariantService.update("v-1", updateReq)).getErrorCode());

        // Update stock valid & invalid
        assertEquals(12, productVariantService.updateStock("v-1", 12).getStock());
        assertEquals(ErrorCode.INVALID_STOCK,
                assertThrows(AppException.class, () -> productVariantService.updateStock("v-1", -1)).getErrorCode());
        assertEquals(ErrorCode.INVALID_STOCK,
                assertThrows(AppException.class, () -> productVariantService.updateStock("v-1", null)).getErrorCode());

        // Delete & not found
        productVariantService.delete("v-1");
        verify(productVariantRepository).delete(v);
        verify(productSearchService, atLeastOnce()).indexProductQuietly(p);

        when(productVariantRepository.findById("missing")).thenReturn(Optional.empty());
        assertEquals(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED,
                assertThrows(AppException.class, () -> productVariantService.getById("missing")).getErrorCode());
    }

    @Test
    void productImageService_addGetDelete() {
        Product p = product();
        when(productRepository.findById("p-1")).thenReturn(Optional.of(p));
        when(productImageRepository.saveAndFlush(any(ProductImage.class))).thenAnswer(inv -> {
            ProductImage img = inv.getArgument(0);
            img.setId("img-1");
            return img;
        });

        ProductImageCreationRequest req = ProductImageCreationRequest.builder().url("https://img/1.png").build();
        ProductImageResponse added = productImageService.add("p-1", req);
        assertEquals("img-1", added.getId());

        ProductImage stored = new ProductImage();
        stored.setId("img-1");
        stored.setProduct(p);
        stored.setUrl("https://img/1.png");
        when(productImageRepository.findAllByProduct_Id("p-1")).thenReturn(List.of(stored));
        assertEquals(1, productImageService.getByProductId("p-1").size());

        when(productImageRepository.findById("img-1")).thenReturn(Optional.of(stored));
        productImageService.delete("img-1");
        verify(productImageRepository).delete(stored);

        when(productImageRepository.findById("missing")).thenReturn(Optional.empty());
        assertEquals(ErrorCode.PRODUCT_IMAGE_NOT_EXISTED,
                assertThrows(AppException.class, () -> productImageService.delete("missing")).getErrorCode());
    }

    @Test
    void productSpecificationService_createGetReplaceDelete() {
        Product p = product();
        when(productRepository.findById("p-1")).thenReturn(Optional.of(p));
        when(specificationRepository.saveAllAndFlush(anyList())).thenAnswer(inv -> {
            List<ProductSpecification> list = inv.getArgument(0);
            list.forEach(s -> s.setId("sp-1"));
            return list;
        });

        ProductSpecificationBatchRequest batch = ProductSpecificationBatchRequest.builder()
                .specifications(List.of(ProductSpecificationRequest.builder()
                        .name("CPU").value("i9").groupName("Hiệu năng").build()))
                .build();

        assertEquals(1, productSpecificationService.createAll("p-1", batch).size());
        assertEquals(1, productSpecificationService.replaceAll("p-1", batch).size());
        verify(specificationRepository).deleteAllByProduct_Id("p-1");

        ProductSpecification stored = new ProductSpecification();
        stored.setId("sp-1");
        stored.setProduct(p);
        stored.setName("CPU");
        stored.setValue("i9");
        when(specificationRepository.findAllByProduct_Id("p-1")).thenReturn(List.of(stored));
        assertEquals(1, productSpecificationService.getByProductId("p-1").size());

        when(specificationRepository.findById("sp-1")).thenReturn(Optional.of(stored));
        productSpecificationService.delete("sp-1");
        verify(specificationRepository).delete(stored);

        when(specificationRepository.findById("missing")).thenReturn(Optional.empty());
        assertEquals(ErrorCode.PRODUCT_SPECIFICATION_NOT_EXISTED,
                assertThrows(AppException.class, () -> productSpecificationService.delete("missing")).getErrorCode());
    }

    @Test
    void variantAttributeService_createGetReplaceDelete() {
        Product p = product();
        ProductVariant v = variant(p);
        when(productVariantRepository.findById("v-1")).thenReturn(Optional.of(v));
        when(productRepository.findById("p-1")).thenReturn(Optional.of(p));
        when(attributeRepository.saveAll(anyList())).thenAnswer(inv -> {
            List<VariantAttribute> list = inv.getArgument(0);
            list.forEach(a -> a.setId("a-1"));
            return list;
        });

        VariantAttributeBatchRequest batch = VariantAttributeBatchRequest.builder()
                .attributes(List.of(VariantAttributeRequest.builder().name("RAM").value("32GB").build()))
                .build();

        assertEquals(1, variantAttributeService.createAll("v-1", batch).size());
        assertEquals(1, variantAttributeService.replaceAll("v-1", batch).size());
        verify(attributeRepository).deleteAllByProductVariant_Id("v-1");

        VariantAttribute stored = new VariantAttribute();
        stored.setId("a-1");
        stored.setProductVariant(v);
        stored.setName("RAM");
        stored.setValue("32GB");
        when(attributeRepository.findAllByProductVariant_Id("v-1")).thenReturn(List.of(stored));
        assertEquals(1, variantAttributeService.getByProductVariantId("v-1").size());

        when(attributeRepository.findById("a-1")).thenReturn(Optional.of(stored));
        variantAttributeService.delete("a-1");
        verify(attributeRepository).delete(stored);

        when(attributeRepository.findById("missing")).thenReturn(Optional.empty());
        assertEquals(ErrorCode.VARIANT_ATTRIBUTE_NOT_EXISTED,
                assertThrows(AppException.class, () -> variantAttributeService.delete("missing")).getErrorCode());
    }
}
