package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.ProductImageCreationRequest;
import com.ptechstore.backend_service.dto.response.ProductImageResponse;
import com.ptechstore.backend_service.service.product.IProductImageService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/product-images")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductImageController {
    IProductImageService productImageService;

    @PostMapping("/product/{productId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<ProductImageResponse> add(
            @PathVariable String productId,
            @RequestBody @Valid ProductImageCreationRequest request) {
        return ApiResponse.<ProductImageResponse>builder()
                .result(productImageService.add(productId, request))
                .build();
    }

    @GetMapping("/product/{productId}")
    ApiResponse<List<ProductImageResponse>> getByProductId(@PathVariable String productId) {
        return ApiResponse.<List<ProductImageResponse>>builder()
                .result(productImageService.getByProductId(productId))
                .build();
    }

    @DeleteMapping("/{imageId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String imageId) {
        productImageService.delete(imageId);
        return ApiResponse.<Void>builder().build();
    }
}
