package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.PromotionRequest;
import com.ptechstore.backend_service.dto.response.PromotionResponse;
import com.ptechstore.backend_service.service.promotion.IPromotionService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/promotions")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PromotionController {
    IPromotionService promotionService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<PromotionResponse> create(@RequestBody @Valid PromotionRequest request) {
        return ApiResponse.<PromotionResponse>builder()
                .result(promotionService.create(request))
                .build();
    }

    @GetMapping
    ApiResponse<List<PromotionResponse>> getAll() {
        return ApiResponse.<List<PromotionResponse>>builder()
                .result(promotionService.getAll())
                .build();
    }

    @GetMapping("/active")
    ApiResponse<List<PromotionResponse>> getActivePromotions() {
        return ApiResponse.<List<PromotionResponse>>builder()
                .result(promotionService.getActivePromotions())
                .build();
    }

    @GetMapping("/{promotionId}")
    ApiResponse<PromotionResponse> getById(@PathVariable String promotionId) {
        return ApiResponse.<PromotionResponse>builder()
                .result(promotionService.getById(promotionId))
                .build();
    }

    @PutMapping("/{promotionId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<PromotionResponse> update(
            @PathVariable String promotionId,
            @RequestBody @Valid PromotionRequest request) {
        return ApiResponse.<PromotionResponse>builder()
                .result(promotionService.update(promotionId, request))
                .build();
    }

    @DeleteMapping("/{promotionId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String promotionId) {
        promotionService.delete(promotionId);
        return ApiResponse.<Void>builder().build();
    }
}
