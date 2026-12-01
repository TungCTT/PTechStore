package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.common.type.ProductStatus;
import com.ptechstore.backend_service.configuration.CacheConfig;
import com.ptechstore.backend_service.dto.request.ProductCreationRequest;
import com.ptechstore.backend_service.dto.request.ProductUpdateRequest;
import com.ptechstore.backend_service.dto.response.BrandResponse;
import com.ptechstore.backend_service.dto.response.CategoryResponse;
import com.ptechstore.backend_service.dto.response.ProductImageResponse;
import com.ptechstore.backend_service.dto.response.ProductResponse;
import com.ptechstore.backend_service.dto.response.ProductSpecificationResponse;
import com.ptechstore.backend_service.dto.response.ProductVariantResponse;
import com.ptechstore.backend_service.dto.response.VariantAttributeResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductImage;
import com.ptechstore.backend_service.model.ProductSpecification;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.model.VariantAttribute;
import com.ptechstore.backend_service.repository.BrandRepository;
import com.ptechstore.backend_service.repository.CategoryRepository;
import com.ptechstore.backend_service.repository.ProductImageRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductReviewRepository;
import com.ptechstore.backend_service.repository.ProductSpecificationRepository;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.repository.VariantAttributeRepository;
import com.ptechstore.backend_service.service.promotion.IPromotionService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductService implements IProductService {
    ProductRepository productRepository;
    BrandRepository brandRepository;
    CategoryRepository categoryRepository;
    ProductVariantRepository productVariantRepository;
    ProductImageRepository productImageRepository;
    ProductReviewRepository productReviewRepository;
    ProductSpecificationRepository specificationRepository;
    VariantAttributeRepository attributeRepository;
    IPromotionService promotionService;
    ProductSearchService productSearchService;

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public ProductResponse create(ProductCreationRequest request) {
        if (productRepository.existsByName(request.getName()))
            throw new AppException(ErrorCode.PRODUCT_EXISTED);

        Product product = new Product();
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setStatus(request.getStatus() == null ? ProductStatus.ACTIVE : request.getStatus());
        applyRelations(product, request.getCategoryId(), request.getBrandId());

        Product saved = productRepository.save(product);
        productSearchService.indexProductQuietly(saved);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponse getById(String id) {
        return toResponse(findActiveProduct(id));
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponse getByIdForAdmin(String id) {
        return toResponse(findProduct(id));
    }

    @Override
    @Cacheable(cacheNames = CacheConfig.PRODUCTS, key = "'all'")
    public List<ProductResponse> getAll() {
        return toResponses(productRepository.findAllByStatus(ProductStatus.ACTIVE));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductResponse> getAllForAdmin() {
        return toResponses(productRepository.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> search(String keyword, String categoryId,
                                        String brandId, Pageable pageable) {
        String keywordPattern = toKeywordPattern(keyword);
        String normalizedCategory = normalizeParam(categoryId);
        String normalizedBrand = normalizeParam(brandId);
        Page<Product> productPage = productRepository.search(ProductStatus.ACTIVE, keywordPattern,
                normalizedCategory, normalizedBrand, pageable);
        List<ProductResponse> content = toResponses(productPage.getContent());
        return new PageImpl<>(content, pageable, productPage.getTotalElements());
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductResponse> filterByPrice(String keyword, String categoryId,
                                               String brandId, BigDecimal minPrice,
                                               BigDecimal maxPrice, String sortDir,
                                               int page, int size) {
        String keywordPattern = toKeywordPattern(keyword);
        String normalizedCategory = normalizeParam(categoryId);
        String normalizedBrand = normalizeParam(brandId);
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.max(size, 1));

        Page<Product> productPage = "desc".equalsIgnoreCase(normalizeParam(sortDir))
                ? productRepository.filterByPriceDesc(
                        ProductStatus.ACTIVE, keywordPattern, normalizedCategory,
                        normalizedBrand, minPrice, maxPrice, pageable)
                : productRepository.filterByPriceAsc(
                        ProductStatus.ACTIVE, keywordPattern, normalizedCategory,
                        normalizedBrand, minPrice, maxPrice, pageable);

        List<ProductResponse> content = toResponses(productPage.getContent());
        return new PageImpl<>(content, pageable, productPage.getTotalElements());
    }

    private String normalizeParam(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String toKeywordPattern(String keyword) {
        return keyword == null || keyword.isBlank()
                ? "%"
                : "%" + keyword.trim().toLowerCase() + "%";
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public ProductResponse update(String id, ProductUpdateRequest request) {
        Product product = findProduct(id);
        if (productRepository.existsByNameAndIdNot(request.getName(), id))
            throw new AppException(ErrorCode.PRODUCT_EXISTED);

        product.setName(request.getName());
        product.setDescription(request.getDescription());
        if (request.getStatus() != null)
            product.setStatus(request.getStatus());
        applyRelations(product, request.getCategoryId(), request.getBrandId());

        Product saved = productRepository.save(product);
        productSearchService.indexProductQuietly(saved);
        return toResponse(saved);
    }

    @Override
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public void delete(String id) {
        Product product = findProduct(id);
        product.setStatus(ProductStatus.INACTIVE);
        productRepository.save(product);
        productSearchService.deleteProductQuietly(id);
    }

    private Product findProduct(String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));
    }

    private Product findActiveProduct(String id) {
        return productRepository.findByIdAndStatus(id, ProductStatus.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));
    }

    private void applyRelations(Product product, String categoryId, String brandId) {
        product.setCategory(categoryRepository.findById(categoryId)
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_EXISTED)));
        product.setBrand(brandRepository.findById(brandId)
                .orElseThrow(() -> new AppException(ErrorCode.BRAND_NOT_EXISTED)));
    }

    private Map<String, RatingStat> loadRatingStatsMap() {
        Map<String, RatingStat> map = new HashMap<>();
        for (Object[] row : productReviewRepository.findRatingStatsByProduct()) {
            if (row != null && row.length >= 3 && row[0] != null) {
                double avg = row[1] != null ? Math.round(((Number) row[1]).doubleValue() * 10.0) / 10.0 : 0.0;
                long count = row[2] != null ? ((Number) row[2]).longValue() : 0L;
                map.put(String.valueOf(row[0]), new RatingStat(avg, count));
            }
        }
        return map;
    }

    private ArrayList<ProductResponse> toResponses(List<Product> products) {
        if (products == null || products.isEmpty()) {
            return new ArrayList<>();
        }

        Set<String> productIds = products.stream()
                .map(Product::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        // Batch 1: Variants for all products
        List<ProductVariant> allVariants = productVariantRepository.findAllByProduct_IdIn(productIds);
        Map<String, List<ProductVariant>> variantsByProduct = new HashMap<>();
        Set<String> variantIds = allVariants.stream()
                .map(ProductVariant::getId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        for (ProductVariant v : allVariants) {
            if (v.getProduct() != null && v.getProduct().getId() != null) {
                variantsByProduct.computeIfAbsent(v.getProduct().getId(), k -> new ArrayList<>()).add(v);
            }
        }

        // Batch 2: Variant attributes for all variants
        Map<String, List<VariantAttribute>> attrsByVariant = new HashMap<>();
        if (!variantIds.isEmpty()) {
            for (VariantAttribute attr : attributeRepository.findAllByProductVariant_IdIn(variantIds)) {
                if (attr.getProductVariant() != null && attr.getProductVariant().getId() != null) {
                    attrsByVariant.computeIfAbsent(attr.getProductVariant().getId(), k -> new ArrayList<>()).add(attr);
                }
            }
        }

        // Batch 3: Images for all products
        Map<String, List<ProductImage>> imagesByProduct = new HashMap<>();
        for (ProductImage img : productImageRepository.findAllByProduct_IdIn(productIds)) {
            if (img.getProduct() != null && img.getProduct().getId() != null) {
                imagesByProduct.computeIfAbsent(img.getProduct().getId(), k -> new ArrayList<>()).add(img);
            }
        }

        // Batch 4: Specifications for all products
        Map<String, List<ProductSpecification>> specsByProduct = new HashMap<>();
        for (ProductSpecification spec : specificationRepository.findAllByProduct_IdIn(productIds)) {
            if (spec.getProduct() != null && spec.getProduct().getId() != null) {
                specsByProduct.computeIfAbsent(spec.getProduct().getId(), k -> new ArrayList<>()).add(spec);
            }
        }

        // Batch 5: Approved review ratings & active promotions for all products/variants
        Map<String, RatingStat> ratingMap = loadRatingStatsMap();
        Map<String, BigDecimal> discountedPriceMap = promotionService.calculateDiscountedPrices(allVariants);

        return products.stream()
                .map(product -> buildProductResponse(
                        product,
                        variantsByProduct.getOrDefault(product.getId(), Collections.emptyList()),
                        attrsByVariant,
                        discountedPriceMap,
                        imagesByProduct.getOrDefault(product.getId(), Collections.emptyList()),
                        specsByProduct.getOrDefault(product.getId(), Collections.emptyList()),
                        ratingMap.get(product.getId())
                ))
                .collect(Collectors.toCollection(ArrayList::new));
    }

    private ProductResponse toResponse(Product product) {
        List<ProductResponse> list = toResponses(List.of(product));
        return list.isEmpty() ? null : list.get(0);
    }

    private ProductResponse buildProductResponse(
            Product product,
            List<ProductVariant> variants,
            Map<String, List<VariantAttribute>> attrsByVariant,
            Map<String, BigDecimal> discountedPriceMap,
            List<ProductImage> images,
            List<ProductSpecification> specs,
            RatingStat ratingStat) {
        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .description(product.getDescription())
                .status(product.getStatus())
                .brand(toBrandResponse(product))
                .category(toCategoryResponse(product))
                .variants(variants.stream()
                        .map(v -> toVariantResponse(
                                v,
                                attrsByVariant.getOrDefault(v.getId(), Collections.emptyList()),
                                discountedPriceMap.getOrDefault(v.getId(), v.getPrice())
                        ))
                        .collect(Collectors.toCollection(ArrayList::new)))
                .images(images.stream()
                        .map(image -> ProductImageResponse.builder()
                                .id(image.getId())
                                .productId(product.getId())
                                .url(image.getUrl())
                                .build())
                        .collect(Collectors.toCollection(ArrayList::new)))
                .specifications(specs.stream()
                        .map(specification -> ProductSpecificationResponse.builder()
                                .id(specification.getId())
                                .productId(product.getId())
                                .name(specification.getName())
                                .value(specification.getValue())
                                .groupName(specification.getGroupName())
                                .build())
                        .collect(Collectors.toCollection(ArrayList::new)))
                .averageRating(ratingStat != null && ratingStat.count() > 0 ? ratingStat.average() : null)
                .reviewCount(ratingStat != null ? ratingStat.count() : 0L)
                .build();
    }

    private record RatingStat(double average, long count) {}

    private BrandResponse toBrandResponse(Product product) {
        return BrandResponse.builder()
                .id(product.getBrand().getId())
                .name(product.getBrand().getName())
                .logoUrl(product.getBrand().getLogoUrl())
                .slug(product.getBrand().getSlug())
                .build();
    }

    private CategoryResponse toCategoryResponse(Product product) {
        return CategoryResponse.builder()
                .id(product.getCategory().getId())
                .name(product.getCategory().getName())
                .slug(product.getCategory().getSlug())
                .build();
    }

    private ProductVariantResponse toVariantResponse(
            ProductVariant variant,
            List<VariantAttribute> attributes,
            BigDecimal discountedPrice) {
        return ProductVariantResponse.builder()
                .id(variant.getId())
                .productId(variant.getProduct().getId())
                .sku(variant.getSku())
                .price(variant.getPrice())
                .discountedPrice(discountedPrice)
                .stock(variant.getStock())
                .imageUrl(variant.getImageUrl())
                .attributes(attributes.stream()
                        .map(attribute -> VariantAttributeResponse.builder()
                                .id(attribute.getId())
                                .productVariantId(variant.getId())
                                .name(attribute.getName())
                                .value(attribute.getValue())
                                .build())
                        .collect(Collectors.toCollection(ArrayList::new)))
                .build();
    }
}
