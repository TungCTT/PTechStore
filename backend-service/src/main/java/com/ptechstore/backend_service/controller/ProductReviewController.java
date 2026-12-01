package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.common.annotation.RateLimit;
import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.common.type.RateLimitType;
import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.ModerationUpdateRequest;
import com.ptechstore.backend_service.dto.request.ProductReviewCreationRequest;
import com.ptechstore.backend_service.dto.response.ProductReviewResponse;
import com.ptechstore.backend_service.dto.response.ProductReviewSummaryResponse;
import com.ptechstore.backend_service.dto.response.ReviewEligibilityResponse;
import com.ptechstore.backend_service.service.engagement.ProductReviewService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/reviews")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ProductReviewController {

    ProductReviewService productReviewService;

    @GetMapping("/product/{productId}")
    ApiResponse<ProductReviewSummaryResponse> getApprovedByProduct(@PathVariable String productId) {
        return ApiResponse.<ProductReviewSummaryResponse>builder()
                .result(productReviewService.getApprovedByProduct(productId))
                .build();
    }

    @GetMapping("/eligibility/{productId}")
    ApiResponse<ReviewEligibilityResponse> checkEligibility(@PathVariable String productId) {
        return ApiResponse.<ReviewEligibilityResponse>builder()
                .result(productReviewService.checkEligibility(productId))
                .build();
    }

    @PostMapping
    @RateLimit(requests = 60, duration = 60, type = RateLimitType.USER)
    ApiResponse<ProductReviewResponse> create(@RequestBody @Valid ProductReviewCreationRequest request) {
        return ApiResponse.<ProductReviewResponse>builder()
                .result(productReviewService.create(request))
                .build();
    }

    @GetMapping("/my-reviews")
    ApiResponse<List<ProductReviewResponse>> getMyReviews() {
        return ApiResponse.<List<ProductReviewResponse>>builder()
                .result(productReviewService.getMyReviews())
                .build();
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<ProductReviewResponse>> getAllForAdmin(
            @RequestParam(required = false) ModerationStatus status) {
        return ApiResponse.<List<ProductReviewResponse>>builder()
                .result(productReviewService.getAllForAdmin(status))
                .build();
    }

    @PatchMapping("/{id}/moderate")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<ProductReviewResponse> moderate(
            @PathVariable String id,
            @RequestBody @Valid ModerationUpdateRequest request) {
        return ApiResponse.<ProductReviewResponse>builder()
                .result(productReviewService.moderate(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    ApiResponse<Void> delete(@PathVariable String id) {
        productReviewService.delete(id);
        return ApiResponse.<Void>builder().build();
    }
}
