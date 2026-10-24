package com.ptechstore.backend_service.service.cart;

import com.ptechstore.backend_service.dto.request.CartItemRequest;
import com.ptechstore.backend_service.dto.request.CartItemUpdateRequest;
import com.ptechstore.backend_service.dto.response.CartResponse;

public interface ICartService {
    CartResponse getMyCart();
    CartResponse getByUserId(String userId);
    CartResponse addItem(CartItemRequest request);
    CartResponse updateItemQuantity(String cartItemId, CartItemUpdateRequest request);
    CartResponse removeItem(String cartItemId);
    void clearMyCart();
}
