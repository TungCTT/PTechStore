package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.configuration.CacheConfig;
import com.ptechstore.backend_service.dto.request.VariantAttributeBatchRequest;
import com.ptechstore.backend_service.dto.request.VariantAttributeRequest;
import com.ptechstore.backend_service.dto.response.VariantAttributeResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.VariantAttribute;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.repository.VariantAttributeRepository;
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
public class VariantAttributeService implements IVariantAttributeService {
    VariantAttributeRepository attributeRepository;
    ProductVariantRepository variantRepository;
    ProductRepository productRepository;

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public List<VariantAttributeResponse> createAll(
            String productVariantId,
            VariantAttributeBatchRequest request) {
        var variant = variantRepository.findById(productVariantId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED));
        productRepository.findById(variant.getProduct().getId())
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));

        List<VariantAttribute> attributes = request.getAttributes().stream()
                .map(item -> toEntity(variant, item))
                .toList();

        return attributeRepository.saveAll(attributes)
                .stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<VariantAttributeResponse> getByProductVariantId(String productVariantId) {
        var variant = variantRepository.findById(productVariantId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED));
        productRepository.findById(variant.getProduct().getId())
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));
        return attributeRepository.findAllByProductVariant_Id(productVariantId)
                .stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public List<VariantAttributeResponse> replaceAll(
            String productVariantId,
            VariantAttributeBatchRequest request) {
        var variant = variantRepository.findById(productVariantId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED));
        productRepository.findById(variant.getProduct().getId())
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));

        attributeRepository.deleteAllByProductVariant_Id(productVariantId);

        List<VariantAttribute> attributes = request.getAttributes().stream()
                .map(item -> toEntity(variant, item))
                .toList();

        return attributeRepository.saveAll(attributes)
                .stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheConfig.PRODUCTS, allEntries = true)
    public void delete(String id) {
        attributeRepository.delete(findAttribute(id));
    }

    private VariantAttribute findAttribute(String id) {
        return attributeRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.VARIANT_ATTRIBUTE_NOT_EXISTED));
    }

    private void applyRequest(VariantAttribute attribute, VariantAttributeRequest request) {
        attribute.setName(request.getName());
        attribute.setValue(request.getValue());
    }

    private VariantAttribute toEntity(
            com.ptechstore.backend_service.model.ProductVariant variant,
            VariantAttributeRequest request) {
        VariantAttribute attribute = new VariantAttribute();
        attribute.setProductVariant(variant);
        applyRequest(attribute, request);
        return attribute;
    }

    private VariantAttributeResponse toResponse(VariantAttribute attribute) {
        return VariantAttributeResponse.builder()
                .id(attribute.getId())
                .productVariantId(attribute.getProductVariant().getId())
                .name(attribute.getName())
                .value(attribute.getValue())
                .build();
    }
}
