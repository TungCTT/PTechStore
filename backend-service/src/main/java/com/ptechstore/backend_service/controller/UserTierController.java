package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.UserTierCreationRequest;
import com.ptechstore.backend_service.dto.request.UserTierPointsRequest;
import com.ptechstore.backend_service.dto.request.UserTierUpdateRequest;
import com.ptechstore.backend_service.dto.response.PointTransactionResponse;
import com.ptechstore.backend_service.dto.response.UserTierResponse;
import com.ptechstore.backend_service.service.usertier.IUserTierService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/user-tiers")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class UserTierController {
    IUserTierService userTierService;

    @GetMapping("/my-tier")
    ApiResponse<UserTierResponse> getMyTier() {
        return ApiResponse.<UserTierResponse>builder()
                .result(userTierService.getMyTier())
                .build();
    }

    @GetMapping("/my-point-history")
    ApiResponse<List<PointTransactionResponse>> getMyPointHistory() {
        return ApiResponse.<List<PointTransactionResponse>>builder()
                .result(userTierService.getMyPointHistory())
                .build();
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<UserTierResponse> create(@RequestBody @Valid UserTierCreationRequest request) {
        return ApiResponse.<UserTierResponse>builder()
                .result(userTierService.create(request))
                .build();
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<UserTierResponse>> getAll() {
        return ApiResponse.<List<UserTierResponse>>builder()
                .result(userTierService.getAll())
                .build();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<UserTierResponse> getById(@PathVariable String id) {
        return ApiResponse.<UserTierResponse>builder()
                .result(userTierService.getById(id))
                .build();
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<UserTierResponse> getByUserId(@PathVariable String userId) {
        return ApiResponse.<UserTierResponse>builder()
                .result(userTierService.getByUserId(userId))
                .build();
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<UserTierResponse> update(@PathVariable String id,
                                         @RequestBody @Valid UserTierUpdateRequest request) {
        return ApiResponse.<UserTierResponse>builder()
                .result(userTierService.update(id, request))
                .build();
    }

    @PostMapping("/{id}/points")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<UserTierResponse> addPoints(@PathVariable String id,
                                            @RequestBody @Valid UserTierPointsRequest request) {
        return ApiResponse.<UserTierResponse>builder()
                .result(userTierService.addPoints(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<Void> delete(@PathVariable String id) {
        userTierService.delete(id);
        return ApiResponse.<Void>builder().build();
    }
}
