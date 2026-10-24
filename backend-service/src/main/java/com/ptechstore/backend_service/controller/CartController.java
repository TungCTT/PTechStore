package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.CartItemRequest;
import com.ptechstore.backend_service.dto.request.CartItemUpdateRequest;
import com.ptechstore.backend_service.dto.response.CartResponse;
import com.ptechstore.backend_service.service.cart.ICartService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/carts")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class CartController {
    ICartService cartService;

    @GetMapping("/my-cart")
    ApiResponse<CartResponse> getMyCart() {
        return ApiResponse.<CartResponse>builder()
                .result(cartService.getMyCart())
                .build();
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    ApiResponse<CartResponse> getByUserId(@PathVariable String userId) {
        return ApiResponse.<CartResponse>builder()
                .result(cartService.getByUserId(userId))
                .build();
    }

    @PostMapping("/items")
    ApiResponse<CartResponse> addItem(@RequestBody @Valid CartItemRequest request) {
        return ApiResponse.<CartResponse>builder()
                .result(cartService.addItem(request))
                .build();
    }

    @PutMapping("/items/{cartItemId}")
    ApiResponse<CartResponse> updateItemQuantity(
            @PathVariable String cartItemId,
            @RequestBody @Valid CartItemUpdateRequest request) {
        return ApiResponse.<CartResponse>builder()
                .result(cartService.updateItemQuantity(cartItemId, request))
                .build();
    }

    @DeleteMapping("/items/{cartItemId}")
    ApiResponse<CartResponse> removeItem(@PathVariable String cartItemId) {
        return ApiResponse.<CartResponse>builder()
                .result(cartService.removeItem(cartItemId))
                .build();
    }

    @DeleteMapping("/my-cart/items")
    ApiResponse<Void> clearMyCart() {
        cartService.clearMyCart();
        return ApiResponse.<Void>builder().build();
    }
}
