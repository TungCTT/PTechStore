package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.configuration.CacheConfig;
import com.ptechstore.backend_service.dto.request.ProductVariantCreationRequest;
import com.ptechstore.backend_service.dto.request.ProductVariantUpdateRequest;
import com.ptechstore.backend_service.dto.response.ProductVariantResponse;
import com.ptechstore.backend_service.dto.response.VariantAttributeResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.repository.VariantAttributeRepository;
import com.ptechstore.backend_service.service.promotion.IPromotionService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductVariantService implements IProductVariantService {
    ProductVariantRepository productVariantRepository;
    ProductRepository productRepository;
    VariantAttributeRepository attributeRepository;
    IPromotionService promotionService;
    ProductSearchService productSearchService;

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public ProductVariantResponse create(String productId, ProductVariantCreationRequest request) {
        if (productVariantRepository.existsBySku(request.getSku()))
            throw new AppException(ErrorCode.PRODUCT_VARIANT_EXISTED);

        Product product = findProduct(productId);
        ProductVariant variant = new ProductVariant();
        variant.setProduct(product);
        applyRequest(variant, request);
        ProductVariant saved = productVariantRepository.saveAndFlush(variant);
        productSearchService.indexProductQuietly(product);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ProductVariantResponse getById(String id) {
        return toResponse(findVariant(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductVariantResponse> getByProductId(String productId) {
        findProduct(productId);
        return productVariantRepository.findAllByProduct_Id(productId)
                .stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public ProductVariantResponse update(String id, ProductVariantUpdateRequest request) {
        ProductVariant variant = findVariant(id);
        if (productVariantRepository.existsBySkuAndIdNot(request.getSku(), id))
            throw new AppException(ErrorCode.PRODUCT_VARIANT_EXISTED);

        applyRequest(variant, request);
        ProductVariant saved = productVariantRepository.saveAndFlush(variant);
        productSearchService.indexProductQuietly(saved.getProduct());
        return toResponse(saved);
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public void delete(String id) {
        ProductVariant variant = findVariant(id);
        Product product = variant.getProduct();
        productVariantRepository.delete(variant);
        productVariantRepository.flush();
        productSearchService.indexProductQuietly(product);
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public ProductVariantResponse updateStock(String id, Integer stock) {
        if (stock == null || stock < 0)
            throw new AppException(ErrorCode.INVALID_STOCK);

        ProductVariant variant = findVariant(id);
        variant.setStock(stock);
        ProductVariant saved = productVariantRepository.saveAndFlush(variant);
        productSearchService.indexProductQuietly(saved.getProduct());
        return toResponse(saved);
    }

    private Product findProduct(String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));
    }

    private ProductVariant findVariant(String id) {
        return productVariantRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED));
    }

    private void applyRequest(ProductVariant variant, ProductVariantCreationRequest request) {
        variant.setSku(request.getSku());
        variant.setPrice(request.getPrice());
        variant.setStock(request.getStock());
        variant.setImageUrl(request.getImageUrl());
    }

    private void applyRequest(ProductVariant variant, ProductVariantUpdateRequest request) {
        variant.setSku(request.getSku());
        variant.setPrice(request.getPrice());
        variant.setStock(request.getStock());
        variant.setImageUrl(request.getImageUrl());
    }

    private ProductVariantResponse toResponse(ProductVariant variant) {
        return ProductVariantResponse.builder()
                .id(variant.getId())
                .productId(variant.getProduct().getId())
                .sku(variant.getSku())
                .price(variant.getPrice())
                .discountedPrice(promotionService.calculateDiscountedPrice(variant))
                .stock(variant.getStock())
                .imageUrl(variant.getImageUrl())
                .attributes(attributeRepository.findAllByProductVariant_Id(variant.getId())
                        .stream().map(attribute -> VariantAttributeResponse.builder()
                                .id(attribute.getId())
                                .productVariantId(variant.getId())
                                .name(attribute.getName())
                                .value(attribute.getValue())
                                .build()).toList())
                .build();
    }
}
