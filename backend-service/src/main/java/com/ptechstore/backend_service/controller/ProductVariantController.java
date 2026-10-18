package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.ProductVariantCreationRequest;
import com.ptechstore.backend_service.dto.request.ProductVariantUpdateRequest;
import com.ptechstore.backend_service.dto.response.ProductVariantResponse;
import com.ptechstore.backend_service.service.product.IProductVariantService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/product-variants")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductVariantController {
    IProductVariantService productVariantService;

    @PostMapping("/product/{productId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<ProductVariantResponse> create(
            @PathVariable String productId,
            @RequestBody @Valid ProductVariantCreationRequest request) {
        return ApiResponse.<ProductVariantResponse>builder()
                .result(productVariantService.create(productId, request))
                .build();
    }

    @GetMapping("/{variantId}")
    ApiResponse<ProductVariantResponse> getById(@PathVariable String variantId) {
        return ApiResponse.<ProductVariantResponse>builder()
                .result(productVariantService.getById(variantId))
                .build();
    }

    @GetMapping("/product/{productId}")
    ApiResponse<List<ProductVariantResponse>> getByProductId(@PathVariable String productId) {
        return ApiResponse.<List<ProductVariantResponse>>builder()
                .result(productVariantService.getByProductId(productId))
                .build();
    }

    @PutMapping("/{variantId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<ProductVariantResponse> update(
            @PathVariable String variantId,
            @RequestBody @Valid ProductVariantUpdateRequest request) {
        return ApiResponse.<ProductVariantResponse>builder()
                .result(productVariantService.update(variantId, request))
                .build();
    }

    @PatchMapping("/{variantId}/stock")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<ProductVariantResponse> updateStock(
            @PathVariable String variantId,
            @RequestParam Integer stock) {
        return ApiResponse.<ProductVariantResponse>builder()
                .result(productVariantService.updateStock(variantId, stock))
                .build();
    }

    @DeleteMapping("/{variantId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String variantId) {
        productVariantService.delete(variantId);
        return ApiResponse.<Void>builder().build();
    }
}
