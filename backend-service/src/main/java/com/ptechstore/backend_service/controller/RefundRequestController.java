package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.common.type.RefundStatus;
import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.RefundRequestCreationRequest;
import com.ptechstore.backend_service.dto.request.RefundStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.RefundEligibilityResponse;
import com.ptechstore.backend_service.dto.response.RefundRequestResponse;
import com.ptechstore.backend_service.service.refund.IRefundRequestService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/refund-requests")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RefundRequestController {
    IRefundRequestService refundRequestService;

    @GetMapping("/eligibility/{orderCode}")
    ApiResponse<RefundEligibilityResponse> checkEligibility(@PathVariable String orderCode) {
        return ApiResponse.<RefundEligibilityResponse>builder()
                .result(refundRequestService.checkEligibility(orderCode))
                .build();
    }

    @PostMapping
    ApiResponse<RefundRequestResponse> create(@RequestBody @Valid RefundRequestCreationRequest request) {
        return ApiResponse.<RefundRequestResponse>builder()
                .result(refundRequestService.create(request))
                .build();
    }

    @GetMapping("/my-requests")
    ApiResponse<List<RefundRequestResponse>> getMyRequests() {
        return ApiResponse.<List<RefundRequestResponse>>builder()
                .result(refundRequestService.getMyRequests())
                .build();
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<RefundRequestResponse>> getAll(@RequestParam(required = false) RefundStatus status) {
        return ApiResponse.<List<RefundRequestResponse>>builder()
                .result(refundRequestService.getAll(status))
                .build();
    }

    @GetMapping("/{id}")
    ApiResponse<RefundRequestResponse> getById(@PathVariable String id) {
        return ApiResponse.<RefundRequestResponse>builder()
                .result(refundRequestService.getById(id))
                .build();
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<RefundRequestResponse> updateStatus(
            @PathVariable String id,
            @RequestBody @Valid RefundStatusUpdateRequest request) {
        return ApiResponse.<RefundRequestResponse>builder()
                .result(refundRequestService.updateStatus(id, request))
                .build();
    }

    @PatchMapping("/{id}/cancel")
    ApiResponse<RefundRequestResponse> cancelMyRequest(@PathVariable String id) {
        return ApiResponse.<RefundRequestResponse>builder()
                .result(refundRequestService.cancelMyRequest(id))
                .build();
    }
}
