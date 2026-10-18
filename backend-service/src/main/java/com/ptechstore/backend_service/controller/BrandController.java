package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.BrandRequest;
import com.ptechstore.backend_service.dto.response.BrandResponse;
import com.ptechstore.backend_service.service.brand.IBrandService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/brands")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class BrandController {
    IBrandService brandService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<BrandResponse> create(@RequestBody @Valid BrandRequest request) {
        return ApiResponse.<BrandResponse>builder()
                .result(brandService.create(request))
                .build();
    }

    @GetMapping
    ApiResponse<List<BrandResponse>> getAll() {
        return ApiResponse.<List<BrandResponse>>builder()
                .result(brandService.getAll())
                .build();
    }

    @GetMapping("/{brandId}")
    ApiResponse<BrandResponse> getById(@PathVariable String brandId) {
        return ApiResponse.<BrandResponse>builder()
                .result(brandService.getById(brandId))
                .build();
    }

    @PutMapping("/{brandId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<BrandResponse> update(@PathVariable String brandId,
                                      @RequestBody @Valid BrandRequest request) {
        return ApiResponse.<BrandResponse>builder()
                .result(brandService.update(brandId, request))
                .build();
    }

    @DeleteMapping("/{brandId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String brandId) {
        brandService.delete(brandId);
        return ApiResponse.<Void>builder().build();
    }
}
