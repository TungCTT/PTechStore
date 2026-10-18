package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.dto.request.ProductImageCreationRequest;
import com.ptechstore.backend_service.dto.response.ProductImageResponse;

import java.util.List;

public interface IProductImageService {
    ProductImageResponse add(String productId, ProductImageCreationRequest request);
    List<ProductImageResponse> getByProductId(String productId);
    void delete(String imageId);
}
