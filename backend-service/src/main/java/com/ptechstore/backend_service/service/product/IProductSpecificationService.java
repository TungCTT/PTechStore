package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.dto.request.ProductSpecificationBatchRequest;
import com.ptechstore.backend_service.dto.response.ProductSpecificationResponse;

import java.util.List;

public interface IProductSpecificationService {
    List<ProductSpecificationResponse> createAll(
            String productId,
            ProductSpecificationBatchRequest request
    );
    List<ProductSpecificationResponse> getByProductId(String productId);
    List<ProductSpecificationResponse> replaceAll(
            String productId,
            ProductSpecificationBatchRequest request
    );
    void delete(String id);
}
