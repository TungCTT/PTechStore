package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.ProductSpecificationBatchRequest;
import com.ptechstore.backend_service.dto.response.ProductSpecificationResponse;
import com.ptechstore.backend_service.service.product.IProductSpecificationService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/product-specifications")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductSpecificationController {
    IProductSpecificationService productSpecificationService;

    @PostMapping("/product/{productId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<ProductSpecificationResponse>> createAll(
            @PathVariable String productId,
            @RequestBody @Valid ProductSpecificationBatchRequest request) {
        return ApiResponse.<List<ProductSpecificationResponse>>builder()
                .result(productSpecificationService.createAll(productId, request))
                .build();
    }

    @GetMapping("/product/{productId}")
    ApiResponse<List<ProductSpecificationResponse>> getByProductId(@PathVariable String productId) {
        return ApiResponse.<List<ProductSpecificationResponse>>builder()
                .result(productSpecificationService.getByProductId(productId))
                .build();
    }

    @PutMapping("/product/{productId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<ProductSpecificationResponse>> replaceAll(
            @PathVariable String productId,
            @RequestBody @Valid ProductSpecificationBatchRequest request) {
        return ApiResponse.<List<ProductSpecificationResponse>>builder()
                .result(productSpecificationService.replaceAll(productId, request))
                .build();
    }

    @DeleteMapping("/{specificationId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String specificationId) {
        productSpecificationService.delete(specificationId);
        return ApiResponse.<Void>builder().build();
    }
}
