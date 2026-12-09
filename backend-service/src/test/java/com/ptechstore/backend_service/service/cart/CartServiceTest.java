package com.ptechstore.backend_service.service.cart;

import com.ptechstore.backend_service.common.type.ProductStatus;
import com.ptechstore.backend_service.dto.request.CartItemRequest;
import com.ptechstore.backend_service.dto.request.CartItemUpdateRequest;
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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private CartRepository cartRepository;
    @Mock
    private CartItemRepository cartItemRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private IPromotionService promotionService;

    private CartService cartService;

    @BeforeEach
    void setUp() {
        cartService = new CartService(
                cartRepository,
                cartItemRepository,
                productVariantRepository,
                productRepository,
                userRepository,
                promotionService
        );
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("customer@ptechstore.com", null, List.of())
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private User buildUser(String id, String email) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        return u;
    }

    private ProductVariant buildVariant(String id, int stock, BigDecimal price) {
        Product product = new Product();
        product.setId("prod-1");
        product.setName("MacBook Pro 14");
        product.setStatus(ProductStatus.ACTIVE);

        ProductVariant variant = new ProductVariant();
        variant.setId(id);
        variant.setSku("MBP-14-M3");
        variant.setStock(stock);
        variant.setPrice(price);
        variant.setProduct(product);
        return variant;
    }

    @Test
    void getMyCart_andGetByUserId_createCartWhenMissing() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(userRepository.findById("user-1")).thenReturn(Optional.of(user));
        when(cartRepository.findByUser_Id("user-1")).thenReturn(Optional.empty());
        when(cartRepository.save(any(Cart.class))).thenAnswer(inv -> {
            Cart c = inv.getArgument(0);
            c.setId("cart-new");
            return c;
        });
        when(cartItemRepository.findAllByCart_Id("cart-new")).thenReturn(List.of());

        CartResponse myCart = cartService.getMyCart();
        assertEquals("cart-new", myCart.getId());
        assertEquals(0, myCart.getTotalItems());

        CartResponse byUser = cartService.getByUserId("user-1");
        assertEquals("cart-new", byUser.getId());
    }

    @Test
    void addItem_withNonPositiveQuantity_throwsInvalidCartQuantity() {
        CartItemRequest req = CartItemRequest.builder().variantId("var-1").quantity(0).build();

        AppException ex = assertThrows(AppException.class, () -> cartService.addItem(req));
        assertEquals(ErrorCode.INVALID_CART_QUANTITY, ex.getErrorCode());
    }

    @Test
    void addItem_whenExceedingStock_throwsOutOfStock() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Cart cart = new Cart();
        cart.setId("cart-1");
        cart.setUser(user);
        ProductVariant variant = buildVariant("var-1", 3, new BigDecimal("25000000"));

        CartItem existing = new CartItem();
        existing.setId("ci-1");
        existing.setCart(cart);
        existing.setVariant(variant);
        existing.setQuantity(2);

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(cartRepository.findByUser_IdForUpdate("user-1")).thenReturn(Optional.of(cart));
        when(productVariantRepository.findById("var-1")).thenReturn(Optional.of(variant));
        when(productRepository.findByIdAndStatus("prod-1", ProductStatus.ACTIVE)).thenReturn(Optional.of(variant.getProduct()));
        when(cartItemRepository.findByCart_IdAndVariant_Id("cart-1", "var-1")).thenReturn(Optional.of(existing));

        CartItemRequest req = CartItemRequest.builder().variantId("var-1").quantity(2).build();

        AppException ex = assertThrows(AppException.class, () -> cartService.addItem(req));
        assertEquals(ErrorCode.OUT_OF_STOCK, ex.getErrorCode());
        verify(cartItemRepository, never()).save(any());
    }

    @Test
    void addItem_whenNewItemInNewCart_createsCartAndItem() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        ProductVariant variant = buildVariant("var-1", 10, new BigDecimal("15000000"));

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(cartRepository.findByUser_IdForUpdate("user-1")).thenReturn(Optional.empty());
        when(cartRepository.saveAndFlush(any(Cart.class))).thenAnswer(inv -> {
            Cart c = inv.getArgument(0);
            c.setId("cart-1");
            return c;
        });
        when(productVariantRepository.findById("var-1")).thenReturn(Optional.of(variant));
        when(productRepository.findByIdAndStatus("prod-1", ProductStatus.ACTIVE)).thenReturn(Optional.of(variant.getProduct()));
        when(cartItemRepository.findByCart_IdAndVariant_Id("cart-1", "var-1")).thenReturn(Optional.empty());
        when(cartItemRepository.findAllByCart_Id("cart-1")).thenReturn(List.of());

        CartResponse response = cartService.addItem(CartItemRequest.builder().variantId("var-1").quantity(2).build());

        assertEquals("cart-1", response.getId());
        verify(cartItemRepository).save(any(CartItem.class));
    }

    @Test
    void addItem_whenAlreadyInCart_mergesQuantityAndComputesDiscountedTotal() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Cart cart = new Cart();
        cart.setId("cart-1");
        cart.setUser(user);
        ProductVariant variant = buildVariant("var-1", 10, new BigDecimal("20000000"));

        CartItem existing = new CartItem();
        existing.setId("ci-1");
        existing.setCart(cart);
        existing.setVariant(variant);
        existing.setQuantity(1);

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(cartRepository.findByUser_IdForUpdate("user-1")).thenReturn(Optional.of(cart));
        when(productVariantRepository.findById("var-1")).thenReturn(Optional.of(variant));
        when(productRepository.findByIdAndStatus("prod-1", ProductStatus.ACTIVE)).thenReturn(Optional.of(variant.getProduct()));
        when(cartItemRepository.findByCart_IdAndVariant_Id("cart-1", "var-1")).thenReturn(Optional.of(existing));
        when(cartItemRepository.findAllByCart_Id("cart-1")).thenReturn(List.of(existing));
        when(promotionService.calculateDiscountedPrice(variant)).thenReturn(new BigDecimal("18000000"));

        CartResponse response = cartService.addItem(CartItemRequest.builder().variantId("var-1").quantity(2).build());

        assertEquals(3, existing.getQuantity());
        assertEquals(3, response.getTotalItems());
        assertEquals(0, new BigDecimal("54000000").compareTo(response.getTotalPrice()));
        verify(cartItemRepository).save(existing);
    }

    @Test
    void updateItemQuantity_updatesSuccessfullyAndValidatesBounds() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Cart cart = new Cart();
        cart.setId("cart-1");
        cart.setUser(user);
        ProductVariant variant = buildVariant("var-1", 5, new BigDecimal("10000000"));

        CartItem item = new CartItem();
        item.setId("ci-1");
        item.setCart(cart);
        item.setVariant(variant);
        item.setQuantity(1);

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(cartItemRepository.findById("ci-1")).thenReturn(Optional.of(item));
        when(productVariantRepository.findById("var-1")).thenReturn(Optional.of(variant));
        when(productRepository.findByIdAndStatus("prod-1", ProductStatus.ACTIVE)).thenReturn(Optional.of(variant.getProduct()));
        when(cartItemRepository.findAllByCart_Id("cart-1")).thenReturn(List.of(item));
        when(promotionService.calculateDiscountedPrice(variant)).thenReturn(new BigDecimal("10000000"));

        CartResponse updated = cartService.updateItemQuantity("ci-1", CartItemUpdateRequest.builder().quantity(4).build());
        assertEquals(4, updated.getTotalItems());

        assertEquals(ErrorCode.OUT_OF_STOCK,
                assertThrows(AppException.class, () ->
                        cartService.updateItemQuantity("ci-1", CartItemUpdateRequest.builder().quantity(6).build())).getErrorCode());

        assertEquals(ErrorCode.INVALID_CART_QUANTITY,
                assertThrows(AppException.class, () ->
                        cartService.updateItemQuantity("ci-1", CartItemUpdateRequest.builder().quantity(0).build())).getErrorCode());
    }

    @Test
    void updateItemQuantity_whenOwnedByAnotherUser_throwsUnauthorized() {
        User currentUser = buildUser("user-1", "customer@ptechstore.com");
        User otherUser = buildUser("user-2", "other@ptechstore.com");
        Cart otherCart = new Cart();
        otherCart.setId("cart-2");
        otherCart.setUser(otherUser);

        CartItem otherItem = new CartItem();
        otherItem.setId("ci-other");
        otherItem.setCart(otherCart);
        otherItem.setQuantity(1);

        when(userRepository.findByEmail(currentUser.getEmail())).thenReturn(Optional.of(currentUser));
        when(cartItemRepository.findById("ci-other")).thenReturn(Optional.of(otherItem));

        CartItemUpdateRequest req = CartItemUpdateRequest.builder().quantity(2).build();
        AppException ex = assertThrows(AppException.class, () -> cartService.updateItemQuantity("ci-other", req));

        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void removeItem_andClearMyCart_deleteItems() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Cart cart = new Cart();
        cart.setId("cart-1");
        cart.setUser(user);

        CartItem item = new CartItem();
        item.setId("ci-1");
        item.setCart(cart);
        item.setQuantity(1);

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(cartItemRepository.findById("ci-1")).thenReturn(Optional.of(item));
        when(cartItemRepository.findAllByCart_Id("cart-1")).thenReturn(List.of());

        CartResponse response = cartService.removeItem("ci-1");
        verify(cartItemRepository).delete(item);
        assertEquals(0, response.getTotalItems());

        when(cartRepository.findByUser_Id("user-1")).thenReturn(Optional.of(cart));
        when(cartItemRepository.findAllByCart_Id("cart-1")).thenReturn(List.of(item));
        cartService.clearMyCart();
        verify(cartItemRepository).deleteAll(List.of(item));
    }
}
