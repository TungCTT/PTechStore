package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.TierRequest;
import com.ptechstore.backend_service.dto.response.TierResponse;
import com.ptechstore.backend_service.service.tier.ITierService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/tiers")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class TierController {
    ITierService tierService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TierResponse> create(@RequestBody @Valid TierRequest request) {
        return ApiResponse.<TierResponse>builder()
                .result(tierService.create(request))
                .build();
    }

    @GetMapping
    ApiResponse<List<TierResponse>> getAll() {
        return ApiResponse.<List<TierResponse>>builder()
                .result(tierService.getAll())
                .build();
    }

    @GetMapping("/{tierId}")
    ApiResponse<TierResponse> getById(@PathVariable String tierId) {
        return ApiResponse.<TierResponse>builder()
                .result(tierService.getById(tierId))
                .build();
    }

    @PutMapping("/{tierId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<TierResponse> update(@PathVariable String tierId,
                                     @RequestBody @Valid TierRequest request) {
        return ApiResponse.<TierResponse>builder()
                .result(tierService.update(tierId, request))
                .build();
    }

    @DeleteMapping("/{tierId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String tierId) {
        tierService.delete(tierId);
        return ApiResponse.<Void>builder().build();
    }
}
