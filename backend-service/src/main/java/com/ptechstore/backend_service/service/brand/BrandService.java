package com.ptechstore.backend_service.service.brand;

import com.ptechstore.backend_service.configuration.CacheConfig;
import com.ptechstore.backend_service.dto.request.BrandRequest;
import com.ptechstore.backend_service.dto.response.BrandResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Brand;
import com.ptechstore.backend_service.repository.BrandRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BrandService implements IBrandService {
    BrandRepository brandRepository;
    ProductRepository productRepository;

    @Override
    @CacheEvict(cacheNames = CacheConfig.BRANDS, allEntries = true)
    public BrandResponse create(BrandRequest request) {
        validateUnique(request.getName(), request.getSlug(), null);

        Brand brand = new Brand();
        applyRequest(brand, request);
        return toResponse(brandRepository.save(brand));
    }

    @Override
    @Cacheable(cacheNames = CacheConfig.BRANDS, key = "'all'")
    public List<BrandResponse> getAll() {
        return brandRepository.findAll().stream()
                .map(this::toResponse)
                .collect(Collectors.toCollection(ArrayList::new));
    }

    @Override
    @Cacheable(cacheNames = CacheConfig.BRANDS, key = "#id")
    public BrandResponse getById(String id) {
        return toResponse(findBrand(id));
    }

    @Override
    @CacheEvict(cacheNames = CacheConfig.BRANDS, allEntries = true)
    public BrandResponse update(String id, BrandRequest request) {
        Brand brand = findBrand(id);
        validateUnique(request.getName(), request.getSlug(), id);
        applyRequest(brand, request);
        return toResponse(brandRepository.save(brand));
    }

    @Override
    @CacheEvict(cacheNames = CacheConfig.BRANDS, allEntries = true)
    public void delete(String id) {
        findBrand(id);
        if (productRepository.existsByBrand_Id(id))
            throw new AppException(ErrorCode.BRAND_IN_USE);
        brandRepository.deleteById(id);
    }

    private Brand findBrand(String id) {
        return brandRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.BRAND_NOT_EXISTED));
    }

    private void validateUnique(String name, String slug, String id) {
        boolean duplicatedName = id == null
                ? brandRepository.existsByName(name)
                : brandRepository.existsByNameAndIdNot(name, id);
        boolean duplicatedSlug = id == null
                ? brandRepository.existsBySlug(slug)
                : brandRepository.existsBySlugAndIdNot(slug, id);

        if (duplicatedName || duplicatedSlug)
            throw new AppException(ErrorCode.BRAND_EXISTED);
    }

    private void applyRequest(Brand brand, BrandRequest request) {
        brand.setName(request.getName());
        brand.setLogoUrl(request.getLogoUrl());
        brand.setSlug(request.getSlug());
    }

    private BrandResponse toResponse(Brand brand) {
        return BrandResponse.builder()
                .id(brand.getId())
                .name(brand.getName())
                .logoUrl(brand.getLogoUrl())
                .slug(brand.getSlug())
                .build();
    }
}
