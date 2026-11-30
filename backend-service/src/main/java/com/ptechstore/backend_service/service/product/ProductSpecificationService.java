package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.configuration.CacheConfig;
import com.ptechstore.backend_service.dto.request.ProductSpecificationBatchRequest;
import com.ptechstore.backend_service.dto.request.ProductSpecificationRequest;
import com.ptechstore.backend_service.dto.response.ProductSpecificationResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.ProductSpecification;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductSpecificationRepository;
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
public class ProductSpecificationService implements IProductSpecificationService {
    ProductSpecificationRepository specificationRepository;
    ProductRepository productRepository;
    ProductSearchService productSearchService;

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public List<ProductSpecificationResponse> createAll(
            String productId,
            ProductSpecificationBatchRequest request) {
        var product = productRepository.findById(productId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));

        List<ProductSpecification> specifications = request.getSpecifications().stream()
                .map(item -> toEntity(product, item))
                .toList();

        List<ProductSpecification> saved = specificationRepository.saveAllAndFlush(specifications);
        productSearchService.indexProductQuietly(product);
        return saved.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductSpecificationResponse> getByProductId(String productId) {
        productRepository.findById(productId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));
        return specificationRepository.findAllByProduct_Id(productId)
                .stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public List<ProductSpecificationResponse> replaceAll(
            String productId,
            ProductSpecificationBatchRequest request) {
        var product = productRepository.findById(productId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));

        specificationRepository.deleteAllByProduct_Id(productId);

        List<ProductSpecification> specifications = request.getSpecifications().stream()
                .map(item -> toEntity(product, item))
                .toList();

        List<ProductSpecification> saved = specificationRepository.saveAllAndFlush(specifications);
        productSearchService.indexProductQuietly(product);
        return saved.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public void delete(String id) {
        ProductSpecification spec = findSpecification(id);
        var product = spec.getProduct();
        specificationRepository.delete(spec);
        specificationRepository.flush();
        productSearchService.indexProductQuietly(product);
    }

    private ProductSpecification findSpecification(String id) {
        return specificationRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_SPECIFICATION_NOT_EXISTED));
    }

    private void applyRequest(ProductSpecification specification, ProductSpecificationRequest request) {
        specification.setName(request.getName());
        specification.setValue(request.getValue());
        specification.setGroupName(request.getGroupName());
    }

    private ProductSpecification toEntity(
            com.ptechstore.backend_service.model.Product product,
            ProductSpecificationRequest request) {
        ProductSpecification specification = new ProductSpecification();
        specification.setProduct(product);
        applyRequest(specification, request);
        return specification;
    }

    private ProductSpecificationResponse toResponse(ProductSpecification specification) {
        return ProductSpecificationResponse.builder()
                .id(specification.getId())
                .productId(specification.getProduct().getId())
                .name(specification.getName())
                .value(specification.getValue())
                .groupName(specification.getGroupName())
                .build();
    }
}
