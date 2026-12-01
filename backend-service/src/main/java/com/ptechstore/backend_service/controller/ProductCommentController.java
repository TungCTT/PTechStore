package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.common.annotation.RateLimit;
import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.common.type.RateLimitType;
import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.ModerationUpdateRequest;
import com.ptechstore.backend_service.dto.request.ProductCommentCreationRequest;
import com.ptechstore.backend_service.dto.response.ProductCommentResponse;
import com.ptechstore.backend_service.service.engagement.ProductCommentService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/comments")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductCommentController {

    ProductCommentService productCommentService;

    @GetMapping("/product/{productId}")
    ApiResponse<List<ProductCommentResponse>> getApprovedByProduct(@PathVariable String productId) {
        return ApiResponse.<List<ProductCommentResponse>>builder()
                .result(productCommentService.getApprovedByProduct(productId))
                .build();
    }

    @PostMapping
    @RateLimit(requests = 60, duration = 60, type = RateLimitType.USER)
    ApiResponse<ProductCommentResponse> create(@RequestBody @Valid ProductCommentCreationRequest request) {
        return ApiResponse.<ProductCommentResponse>builder()
                .result(productCommentService.create(request))
                .build();
    }

    @GetMapping("/my-comments")
    ApiResponse<List<ProductCommentResponse>> getMyComments() {
        return ApiResponse.<List<ProductCommentResponse>>builder()
                .result(productCommentService.getMyComments())
                .build();
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<ProductCommentResponse>> getAllForAdmin(
            @RequestParam(required = false) ModerationStatus status) {
        return ApiResponse.<List<ProductCommentResponse>>builder()
                .result(productCommentService.getAllForAdmin(status))
                .build();
    }

    @PatchMapping("/{id}/moderate")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<ProductCommentResponse> moderate(
            @PathVariable String id,
            @RequestBody @Valid ModerationUpdateRequest request) {
        return ApiResponse.<ProductCommentResponse>builder()
                .result(productCommentService.moderate(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    ApiResponse<Void> delete(@PathVariable String id) {
        productCommentService.delete(id);
        return ApiResponse.<Void>builder().build();
    }
}
