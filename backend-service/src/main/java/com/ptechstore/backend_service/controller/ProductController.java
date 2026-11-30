package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.common.annotation.RateLimit;
import com.ptechstore.backend_service.common.type.RateLimitType;
import com.ptechstore.backend_service.document.ProductDocument;
import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.ProductCreationRequest;
import com.ptechstore.backend_service.dto.request.ProductUpdateRequest;
import com.ptechstore.backend_service.dto.response.ProductResponse;
import com.ptechstore.backend_service.service.product.IProductService;
import com.ptechstore.backend_service.service.product.ProductRecommendationService;
import com.ptechstore.backend_service.service.product.ProductSearchService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/products")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductController {
    IProductService productService;
    ProductSearchService productSearchService;
    ProductRecommendationService productRecommendationService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<ProductResponse> create(@RequestBody @Valid ProductCreationRequest request) {
        return ApiResponse.<ProductResponse>builder()
                .result(productService.create(request))
                .build();
    }

    @GetMapping
    ApiResponse<List<ProductResponse>> getAll() {
        return ApiResponse.<List<ProductResponse>>builder()
                .result(productService.getAll())
                .build();
    }

    @GetMapping("/recommended")
    ApiResponse<List<ProductResponse>> getRecommended(
            @RequestParam(required = false) List<String> recentIds,
            @RequestParam(defaultValue = "5") int limit) {
        return ApiResponse.<List<ProductResponse>>builder()
                .result(productRecommendationService.getRecommended(recentIds, limit))
                .build();
    }

    @GetMapping("/featured")
    ApiResponse<List<ProductResponse>> getFeatured(
            @RequestParam(required = false) String categoryId,
            @RequestParam(defaultValue = "8") int limit) {
        return ApiResponse.<List<ProductResponse>>builder()
                .result(productRecommendationService.getFeatured(categoryId, limit))
                .build();
    }

    @GetMapping("/{productId}/related")
    ApiResponse<List<ProductResponse>> getRelated(
            @PathVariable String productId,
            @RequestParam(defaultValue = "4") int limit) {
        return ApiResponse.<List<ProductResponse>>builder()
                .result(productRecommendationService.getRelated(productId, limit))
                .build();
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<ProductResponse>> getAllForAdmin() {
        return ApiResponse.<List<ProductResponse>>builder()
                .result(productService.getAllForAdmin())
                .build();
    }

    @GetMapping("/admin/{productId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<ProductResponse> getByIdForAdmin(@PathVariable String productId) {
        return ApiResponse.<ProductResponse>builder()
                .result(productService.getByIdForAdmin(productId))
                .build();
    }

    @GetMapping("/search")
    @RateLimit(requests = 60, duration = 60, type = RateLimitType.IP)
    ApiResponse<Page<ProductResponse>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String brandId,
            @PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.<Page<ProductResponse>>builder()
                .result(productService.search(keyword, categoryId, brandId, pageable))
                .build();
    }

    @GetMapping("/es/search")
    @RateLimit(requests = 60, duration = 60, type = RateLimitType.IP)
    ApiResponse<Page<ProductDocument>> esSearch(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String brandId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.<Page<ProductDocument>>builder()
                .result(productSearchService.search(keyword, categoryId, brandId, minPrice, maxPrice, page, size))
                .build();
    }

    @GetMapping("/es/suggest")
    @RateLimit(requests = 60, duration = 60, type = RateLimitType.IP)
    ApiResponse<List<ProductDocument>> esSuggest(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "6") int limit) {
        return ApiResponse.<List<ProductDocument>>builder()
                .result(productSearchService.suggest(keyword, limit))
                .build();
    }

    @PostMapping("/es/reindex")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Long> esReindex() {
        return ApiResponse.<Long>builder()
                .result(productSearchService.reindexAll())
                .build();
    }

    @GetMapping("/filter-price")
    ApiResponse<Page<ProductResponse>> filterByPrice(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String brandId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "asc") String sortDir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.<Page<ProductResponse>>builder()
                .result(productService.filterByPrice(
                        keyword, categoryId, brandId, minPrice, maxPrice, sortDir, page, size))
                .build();
    }

    @GetMapping("/{productId}")
    ApiResponse<ProductResponse> getById(@PathVariable String productId) {
        return ApiResponse.<ProductResponse>builder()
                .result(productService.getById(productId))
                .build();
    }

    @PutMapping("/{productId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<ProductResponse> update(@PathVariable String productId,
                                         @RequestBody @Valid ProductUpdateRequest request) {
        return ApiResponse.<ProductResponse>builder()
                .result(productService.update(productId, request))
                .build();
    }

    @DeleteMapping("/{productId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String productId) {
        productService.delete(productId);
        return ApiResponse.<Void>builder().build();
    }
}
