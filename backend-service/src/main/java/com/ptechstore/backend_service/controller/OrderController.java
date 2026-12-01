package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.common.annotation.RateLimit;
import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.RateLimitType;
import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.OrderCreationRequest;
import com.ptechstore.backend_service.dto.request.OrderReturnRequest;
import com.ptechstore.backend_service.dto.request.OrderStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.OrderResponse;
import com.ptechstore.backend_service.service.order.IOrderService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class OrderController {
    IOrderService orderService;

    @PostMapping
    @RateLimit(requests = 60, duration = 60, type = RateLimitType.USER)
    ApiResponse<OrderResponse> create(@RequestBody @Valid OrderCreationRequest request) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.create(request))
                .build();
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<OrderResponse>> getAll(@RequestParam(required = false) OrderStatus status) {
        return ApiResponse.<List<OrderResponse>>builder()
                .result(orderService.getAll(status))
                .build();
    }

    @GetMapping("/my-orders")
    ApiResponse<List<OrderResponse>> getMyOrders() {
        return ApiResponse.<List<OrderResponse>>builder()
                .result(orderService.getMyOrders())
                .build();
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<List<OrderResponse>> getByUserId(@PathVariable String userId) {
        return ApiResponse.<List<OrderResponse>>builder()
                .result(orderService.getByUserId(userId))
                .build();
    }

    @GetMapping("/{orderId}")
    ApiResponse<OrderResponse> getById(@PathVariable String orderId) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.getById(orderId))
                .build();
    }

    @GetMapping("/code/{orderCode}")
    ApiResponse<OrderResponse> getByOrderCode(@PathVariable String orderCode) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.getByOrderCode(orderCode))
                .build();
    }

    @PatchMapping("/{orderId}/status")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<OrderResponse> updateStatus(
            @PathVariable String orderId,
            @RequestBody @Valid OrderStatusUpdateRequest request) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.updateStatus(orderId, request))
                .build();
    }

    @PatchMapping("/{orderId}/cancel")
    ApiResponse<OrderResponse> cancelMyOrder(@PathVariable String orderId) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.cancelMyOrder(orderId))
                .build();
    }

    @PatchMapping("/{orderId}/return")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<OrderResponse> returnMyOrder(
            @PathVariable String orderId,
            @RequestBody(required = false) OrderReturnRequest request) {
        return ApiResponse.<OrderResponse>builder()
                .result(orderService.returnMyOrder(orderId, request))
                .build();
    }
}
