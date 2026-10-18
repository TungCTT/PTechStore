package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.VariantAttributeBatchRequest;
import com.ptechstore.backend_service.dto.response.VariantAttributeResponse;
import com.ptechstore.backend_service.service.product.IVariantAttributeService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/variant-attributes")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class VariantAttributeController {
    IVariantAttributeService variantAttributeService;

    @PostMapping("/variant/{variantId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<VariantAttributeResponse>> createAll(
            @PathVariable String variantId,
            @RequestBody @Valid VariantAttributeBatchRequest request) {
        return ApiResponse.<List<VariantAttributeResponse>>builder()
                .result(variantAttributeService.createAll(variantId, request))
                .build();
    }

    @GetMapping("/variant/{variantId}")
    ApiResponse<List<VariantAttributeResponse>> getByProductVariantId(
            @PathVariable String variantId) {
        return ApiResponse.<List<VariantAttributeResponse>>builder()
                .result(variantAttributeService.getByProductVariantId(variantId))
                .build();
    }

    @PutMapping("/variant/{variantId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<VariantAttributeResponse>> replaceAll(
            @PathVariable String variantId,
            @RequestBody @Valid VariantAttributeBatchRequest request) {
        return ApiResponse.<List<VariantAttributeResponse>>builder()
                .result(variantAttributeService.replaceAll(variantId, request))
                .build();
    }

    @DeleteMapping("/{attributeId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String attributeId) {
        variantAttributeService.delete(attributeId);
        return ApiResponse.<Void>builder().build();
    }
}
