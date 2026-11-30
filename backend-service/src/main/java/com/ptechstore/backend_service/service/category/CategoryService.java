package com.ptechstore.backend_service.service.category;

import com.ptechstore.backend_service.configuration.CacheConfig;
import com.ptechstore.backend_service.dto.request.CategoryRequest;
import com.ptechstore.backend_service.dto.response.CategoryResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Category;
import com.ptechstore.backend_service.repository.CategoryRepository;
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
public class CategoryService implements ICategoryService {
    CategoryRepository categoryRepository;
    ProductRepository productRepository;

    @Override
    @CacheEvict(cacheNames = CacheConfig.CATEGORIES, allEntries = true)
    public CategoryResponse create(CategoryRequest request) {
        validateUnique(request.getName(), request.getSlug(), null);

        Category category = new Category();
        applyRequest(category, request);
        return toResponse(categoryRepository.save(category));
    }

    @Override
    @Cacheable(cacheNames = CacheConfig.CATEGORIES, key = "'all'")
    public List<CategoryResponse> getAll() {
        return categoryRepository.findAll().stream()
                .map(this::toResponse)
                .collect(Collectors.toCollection(ArrayList::new));
    }

    @Override
    @Cacheable(cacheNames = CacheConfig.CATEGORIES, key = "#id")
    public CategoryResponse getById(String id) {
        return toResponse(findCategory(id));
    }

    @Override
    @CacheEvict(cacheNames = CacheConfig.CATEGORIES, allEntries = true)
    public CategoryResponse update(String id, CategoryRequest request) {
        Category category = findCategory(id);
        validateUnique(request.getName(), request.getSlug(), id);
        applyRequest(category, request);
        return toResponse(categoryRepository.save(category));
    }

    @Override
    @CacheEvict(cacheNames = CacheConfig.CATEGORIES, allEntries = true)
    public void delete(String id) {
        findCategory(id);
        if (productRepository.existsByCategory_Id(id))
            throw new AppException(ErrorCode.CATEGORY_IN_USE);
        categoryRepository.deleteById(id);
    }

    private Category findCategory(String id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_EXISTED));
    }

    private void validateUnique(String name, String slug, String id) {
        boolean duplicatedName = id == null
                ? categoryRepository.existsByName(name)
                : categoryRepository.existsByNameAndIdNot(name, id);
        boolean duplicatedSlug = id == null
                ? categoryRepository.existsBySlug(slug)
                : categoryRepository.existsBySlugAndIdNot(slug, id);

        if (duplicatedName || duplicatedSlug)
            throw new AppException(ErrorCode.CATEGORY_EXISTED);
    }

    private void applyRequest(Category category, CategoryRequest request) {
        category.setName(request.getName());
        category.setSlug(request.getSlug());
    }

    private CategoryResponse toResponse(Category category) {
        return CategoryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .slug(category.getSlug())
                .build();
    }
}
