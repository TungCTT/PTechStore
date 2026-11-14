package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.dto.request.ProductCreationRequest;
import com.ptechstore.backend_service.dto.request.ProductUpdateRequest;
import com.ptechstore.backend_service.dto.response.ProductResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;

public interface IProductService {
    ProductResponse create(ProductCreationRequest request);
    ProductResponse getById(String id);
    ProductResponse getByIdForAdmin(String id);
    List<ProductResponse> getAll();
    List<ProductResponse> getAllForAdmin();
    Page<ProductResponse> search(
            String keyword,
            String categoryId,
            String brandId,
            Pageable pageable
    );
    Page<ProductResponse> filterByPrice(
            String keyword,
            String categoryId,
            String brandId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String sortDir,
            int page,
            int size
    );
    ProductResponse update(String id, ProductUpdateRequest request);
    void delete(String id);
}
