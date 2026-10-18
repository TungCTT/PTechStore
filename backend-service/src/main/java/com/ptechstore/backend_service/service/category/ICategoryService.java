package com.ptechstore.backend_service.service.category;

import com.ptechstore.backend_service.dto.request.CategoryRequest;
import com.ptechstore.backend_service.dto.response.CategoryResponse;

import java.util.List;

public interface ICategoryService {
    CategoryResponse create(CategoryRequest request);
    List<CategoryResponse> getAll();
    CategoryResponse getById(String id);
    CategoryResponse update(String id, CategoryRequest request);
    void delete(String id);
}
