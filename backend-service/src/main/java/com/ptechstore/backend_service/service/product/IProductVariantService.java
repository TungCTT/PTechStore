package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.dto.request.ProductVariantCreationRequest;
import com.ptechstore.backend_service.dto.request.ProductVariantUpdateRequest;
import com.ptechstore.backend_service.dto.response.ProductVariantResponse;

import java.util.List;

public interface IProductVariantService {
    ProductVariantResponse create(
            String productId,
            ProductVariantCreationRequest request
    );
    ProductVariantResponse getById(String id);
    List<ProductVariantResponse> getByProductId(String productId);
    ProductVariantResponse update(
            String id,
            ProductVariantUpdateRequest request
    );
    void delete(String id);
    ProductVariantResponse updateStock(
            String id,
            Integer stock
    );
}
