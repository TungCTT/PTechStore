package com.ptechstore.backend_service.service.cart;

import com.ptechstore.backend_service.common.type.ProductStatus;
import com.ptechstore.backend_service.dto.request.CartItemRequest;
import com.ptechstore.backend_service.dto.request.CartItemUpdateRequest;
import com.ptechstore.backend_service.dto.response.CartItemResponse;
import com.ptechstore.backend_service.dto.response.CartResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Cart;
import com.ptechstore.backend_service.model.CartItem;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.CartItemRepository;
import com.ptechstore.backend_service.repository.CartRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.service.promotion.IPromotionService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class CartService implements ICartService {
    CartRepository cartRepository;
    CartItemRepository cartItemRepository;
    ProductVariantRepository productVariantRepository;
    ProductRepository productRepository;
    UserRepository userRepository;
    IPromotionService promotionService;

    @Override
    public CartResponse getMyCart() {
        User currentUser = getCurrentUser();
        Cart cart = getOrCreateCart(currentUser);
        return toResponse(cart);
    }

    @Override
    public CartResponse getByUserId(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        Cart cart = getOrCreateCart(user);
        return toResponse(cart);
    }

    @Override
    @Transactional
    public CartResponse addItem(CartItemRequest request) {
        if (request.getQuantity() == null || request.getQuantity() <= 0)
            throw new AppException(ErrorCode.INVALID_CART_QUANTITY);

        User currentUser = getCurrentUser();
        Cart cart = getOrCreateCartForUpdate(currentUser);
        ProductVariant variant = findActiveVariant(request.getVariantId());

        CartItem cartItem = cartItemRepository
                .findByCart_IdAndVariant_Id(cart.getId(), variant.getId())
                .orElse(null);

        int newQuantity = cartItem == null
                ? request.getQuantity()
                : cartItem.getQuantity() + request.getQuantity();

        int availableStock = variant.getStock() == null ? 0 : variant.getStock();
        if (newQuantity > availableStock)
            throw new AppException(ErrorCode.OUT_OF_STOCK);

        if (cartItem == null) {
            cartItem = new CartItem();
            cartItem.setCart(cart);
            cartItem.setVariant(variant);
        }
        cartItem.setQuantity(newQuantity);
        cartItemRepository.save(cartItem);

        return toResponse(cart);
    }

    @Override
    public CartResponse updateItemQuantity(String cartItemId, CartItemUpdateRequest request) {
        if (request.getQuantity() == null || request.getQuantity() <= 0)
            throw new AppException(ErrorCode.INVALID_CART_QUANTITY);

        User currentUser = getCurrentUser();
        CartItem cartItem = findOwnedCartItem(cartItemId, currentUser.getId());
        ProductVariant variant = findActiveVariant(cartItem.getVariant().getId());

        int availableStock = variant.getStock() == null ? 0 : variant.getStock();
        if (request.getQuantity() > availableStock)
            throw new AppException(ErrorCode.OUT_OF_STOCK);

        cartItem.setQuantity(request.getQuantity());
        cartItemRepository.save(cartItem);

        return toResponse(cartItem.getCart());
    }

    @Override
    public CartResponse removeItem(String cartItemId) {
        User currentUser = getCurrentUser();
        CartItem cartItem = findOwnedCartItem(cartItemId, currentUser.getId());
        Cart cart = cartItem.getCart();
        cartItemRepository.delete(cartItem);
        return toResponse(cart);
    }

    @Override
    public void clearMyCart() {
        User currentUser = getCurrentUser();
        cartRepository.findByUser_Id(currentUser.getId()).ifPresent(cart -> {
            List<CartItem> items = cartItemRepository.findAllByCart_Id(cart.getId());
            if (!items.isEmpty())
                cartItemRepository.deleteAll(items);
        });
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private Cart getOrCreateCart(User user) {
        return cartRepository.findByUser_Id(user.getId())
                .orElseGet(() -> {
                    Cart newCart = new Cart();
                    newCart.setUser(user);
                    return cartRepository.save(newCart);
                });
    }

    private Cart getOrCreateCartForUpdate(User user) {
        return cartRepository.findByUser_IdForUpdate(user.getId())
                .orElseGet(() -> {
                    Cart newCart = new Cart();
                    newCart.setUser(user);
                    return cartRepository.saveAndFlush(newCart);
                });
    }

    private CartItem findOwnedCartItem(String cartItemId, String userId) {
        CartItem cartItem = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new AppException(ErrorCode.CART_ITEM_NOT_EXISTED));

        if (!cartItem.getCart().getUser().getId().equals(userId))
            throw new AppException(ErrorCode.UNAUTHORIZED);

        return cartItem;
    }

    private ProductVariant findActiveVariant(String variantId) {
        ProductVariant variant = productVariantRepository.findById(variantId)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_VARIANT_NOT_EXISTED));

        productRepository.findByIdAndStatus(variant.getProduct().getId(), ProductStatus.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.PRODUCT_NOT_EXISTED));

        return variant;
    }

    private CartResponse toResponse(Cart cart) {
        List<CartItemResponse> itemResponses = cartItemRepository.findAllByCart_Id(cart.getId())
                .stream()
                .map(this::toItemResponse)
                .toList();

        int totalItems = itemResponses.stream()
                .mapToInt(CartItemResponse::getQuantity)
                .sum();

        BigDecimal totalPrice = itemResponses.stream()
                .map(CartItemResponse::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return CartResponse.builder()
                .id(cart.getId())
                .userId(cart.getUser().getId())
                .totalItems(totalItems)
                .totalPrice(totalPrice)
                .items(itemResponses)
                .build();
    }

    private CartItemResponse toItemResponse(CartItem item) {
        ProductVariant variant = item.getVariant();
        Product product = variant.getProduct();
        int availableStock = variant.getStock() == null ? 0 : variant.getStock();
        boolean isAvailable = product.getStatus() == ProductStatus.ACTIVE
                && availableStock >= item.getQuantity();

        BigDecimal originalPrice = variant.getPrice();
        BigDecimal unitPrice = promotionService.calculateDiscountedPrice(variant);
        BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));

        return CartItemResponse.builder()
                .id(item.getId())
                .cartId(item.getCart().getId())
                .productId(product.getId())
                .productName(product.getName())
                .productStatus(product.getStatus())
                .variantId(variant.getId())
                .sku(variant.getSku())
                .imageUrl(variant.getImageUrl())
                .originalPrice(originalPrice)
                .unitPrice(unitPrice)
                .quantity(item.getQuantity())
                .availableStock(availableStock)
                .available(isAvailable)
                .subtotal(subtotal)
                .build();
    }
}
