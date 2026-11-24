package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.VoucherRequest;
import com.ptechstore.backend_service.dto.response.VoucherApplyResponse;
import com.ptechstore.backend_service.dto.response.VoucherResponse;
import com.ptechstore.backend_service.service.voucher.IVoucherService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/vouchers")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class VoucherController {
    IVoucherService voucherService;

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<VoucherResponse> create(@RequestBody @Valid VoucherRequest request) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.create(request))
                .build();
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<VoucherResponse>> getAll() {
        return ApiResponse.<List<VoucherResponse>>builder()
                .result(voucherService.getAll())
                .build();
    }

    @GetMapping("/available")
    ApiResponse<List<VoucherResponse>> getAvailableVouchers() {
        return ApiResponse.<List<VoucherResponse>>builder()
                .result(voucherService.getAvailableVouchers())
                .build();
    }

    @GetMapping("/my-vouchers")
    ApiResponse<List<VoucherResponse>> getMyVouchers() {
        return ApiResponse.<List<VoucherResponse>>builder()
                .result(voucherService.getMyVouchers())
                .build();
    }

    @PostMapping("/{code}/collect")
    ApiResponse<VoucherResponse> collect(@PathVariable String code) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.collectVoucher(code))
                .build();
    }

    @GetMapping("/{voucherId}")
    ApiResponse<VoucherResponse> getById(@PathVariable String voucherId) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.getById(voucherId))
                .build();
    }

    @GetMapping("/code/{code}")
    ApiResponse<VoucherResponse> getByCode(@PathVariable String code) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.getByCode(code))
                .build();
    }

    @GetMapping("/preview")
    ApiResponse<VoucherApplyResponse> previewDiscount(
            @RequestParam String code,
            @RequestParam BigDecimal subtotal) {
        return ApiResponse.<VoucherApplyResponse>builder()
                .result(voucherService.previewDiscount(code, subtotal))
                .build();
    }

    @PutMapping("/{voucherId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<VoucherResponse> update(
            @PathVariable String voucherId,
            @RequestBody @Valid VoucherRequest request) {
        return ApiResponse.<VoucherResponse>builder()
                .result(voucherService.update(voucherId, request))
                .build();
    }

    @DeleteMapping("/{voucherId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String voucherId) {
        voucherService.delete(voucherId);
        return ApiResponse.<Void>builder().build();
    }
}
