package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.SupplierRequest;
import com.ptechstore.backend_service.dto.response.SupplierResponse;
import com.ptechstore.backend_service.service.supplier.ISupplierService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/suppliers")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class SupplierController {
    ISupplierService supplierService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<SupplierResponse> create(@RequestBody @Valid SupplierRequest request) {
        return ApiResponse.<SupplierResponse>builder()
                .result(supplierService.create(request))
                .build();
    }

    @GetMapping
    ApiResponse<List<SupplierResponse>> getAll() {
        return ApiResponse.<List<SupplierResponse>>builder()
                .result(supplierService.getAll())
                .build();
    }

    @GetMapping("/{supplierId}")
    ApiResponse<SupplierResponse> getById(@PathVariable String supplierId) {
        return ApiResponse.<SupplierResponse>builder()
                .result(supplierService.getById(supplierId))
                .build();
    }

    @PutMapping("/{supplierId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<SupplierResponse> update(
            @PathVariable String supplierId,
            @RequestBody @Valid SupplierRequest request) {
        return ApiResponse.<SupplierResponse>builder()
                .result(supplierService.update(supplierId, request))
                .build();
    }

    @DeleteMapping("/{supplierId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String supplierId) {
        supplierService.delete(supplierId);
        return ApiResponse.<Void>builder().build();
    }
}
