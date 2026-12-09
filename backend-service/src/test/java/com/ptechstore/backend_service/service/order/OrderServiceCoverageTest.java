package com.ptechstore.backend_service.service.order;

import com.ptechstore.backend_service.common.type.*;
import com.ptechstore.backend_service.dto.request.OrderCreationRequest;
import com.ptechstore.backend_service.dto.request.OrderItemRequest;
import com.ptechstore.backend_service.dto.request.OrderReturnRequest;
import com.ptechstore.backend_service.dto.request.OrderStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.OrderResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.*;
import com.ptechstore.backend_service.producer.EmailProducer;
import com.ptechstore.backend_service.repository.*;
import com.ptechstore.backend_service.service.promotion.IPromotionService;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import com.ptechstore.backend_service.service.voucher.VoucherService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceCoverageTest {

    @Mock OrderRepository orderRepository;
    @Mock OrderItemRepository orderItemRepository;
    @Mock ProductVariantRepository productVariantRepository;
    @Mock ProductRepository productRepository;
    @Mock ShipmentRepository shipmentRepository;
    @Mock UserRepository userRepository;
    @Mock UserTierRepository userTierRepository;
    @Mock CartRepository cartRepository;
    @Mock CartItemRepository cartItemRepository;
    @Mock VoucherRepository voucherRepository;
    @Mock VoucherUsageRepository voucherUsageRepository;
    @Mock IPromotionService promotionService;
    @Mock VoucherService voucherService;
    @Mock ILoyaltyPointService loyaltyPointService;
    @Mock EmailProducer emailProducer;

    @InjectMocks OrderService orderService;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void mockAuth(String email, boolean admin) {
        var auths = admin
                ? List.of(new SimpleGrantedAuthority("ROLE_" + PredefinedRole.ADMIN_ROLE))
                : List.of(new SimpleGrantedAuthority("ROLE_" + PredefinedRole.USER_ROLE));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(email, null, auths));
    }

    private User buildUser(String id, String email) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setFullName("Buyer");
        return u;
    }

    private Order buildOrder(String id, User user, OrderStatus status, PaymentStatus paymentStatus) {
        Order o = new Order();
        o.setId(id);
        o.setOrderCode("ORD-" + id);
        o.setUser(user);
        o.setStatus(status);
        o.setPaymentStatus(paymentStatus);
        o.setPaymentMethod(PaymentMethod.VNPAY);
        o.setTotalAmount(new BigDecimal("5000000"));
        o.setShippingAddress("123 Ha Noi");
        return o;
    }

    private OrderItem buildItem(Order order, ProductVariant variant, int qty) {
        OrderItem item = new OrderItem();
        item.setId("oi-1");
        item.setOrder(order);
        item.setVariant(variant);
        item.setItemName("Laptop - SKU1");
        item.setUnitPrice(new BigDecimal("5000000"));
        item.setQuantity(qty);
        item.setSubtotal(new BigDecimal("5000000"));
        return item;
    }

    @Test
    void queryMethods_getAllGetMyOrdersGetByUserIdGetByIdGetByOrderCode() {
        User owner = buildUser("u-1", "buyer@ptech.vn");
        Order order = buildOrder("o-1", owner, OrderStatus.PENDING, PaymentStatus.PENDING);

        when(orderRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(order));
        when(orderRepository.findAllByStatusOrderByCreatedAtDesc(OrderStatus.PENDING)).thenReturn(List.of(order));
        when(orderItemRepository.findAllByOrder_IdIn(anyCollection())).thenReturn(List.of());
        when(shipmentRepository.findAllByOrder_IdInOrderByCreatedAtDesc(anyCollection())).thenReturn(List.of());

        assertEquals(1, orderService.getAll(null).size());
        assertEquals(1, orderService.getAll(OrderStatus.PENDING).size());

        mockAuth("buyer@ptech.vn", false);
        when(userRepository.findByEmail("buyer@ptech.vn")).thenReturn(Optional.of(owner));
        when(orderRepository.findAllByUser_IdOrderByCreatedAtDesc("u-1")).thenReturn(List.of(order));
        assertEquals(1, orderService.getMyOrders().size());

        when(userRepository.existsById("u-1")).thenReturn(true);
        when(userRepository.existsById("missing")).thenReturn(false);
        assertEquals(1, orderService.getByUserId("u-1").size());
        assertEquals(ErrorCode.USER_NOT_EXISTED,
                assertThrows(AppException.class, () -> orderService.getByUserId("missing")).getErrorCode());

        when(orderRepository.findById("o-1")).thenReturn(Optional.of(order));
        when(orderRepository.findByOrderCode("ORD-o-1")).thenReturn(Optional.of(order));
        when(orderItemRepository.findAllByOrder_Id("o-1")).thenReturn(List.of());
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc("o-1")).thenReturn(Optional.empty());

        assertEquals("o-1", orderService.getById("o-1").getId());
        assertEquals("ORD-o-1", orderService.getByOrderCode("ORD-o-1").getOrderCode());
    }

    @Test
    void cancelMyOrder_restoresStockAndValidatesStatusAndOwnership() {
        User owner = buildUser("u-1", "buyer@ptech.vn");
        User other = buildUser("u-2", "other@ptech.vn");
        Order order = buildOrder("o-1", owner, OrderStatus.PENDING, PaymentStatus.PENDING);

        ProductVariant variant = new ProductVariant();
        variant.setId("v-1");
        variant.setSku("SKU-1");
        variant.setStock(3);
        OrderItem item = buildItem(order, variant, 2);

        when(orderRepository.findById("o-1")).thenReturn(Optional.of(order));

        // Unauthorized user
        mockAuth("other@ptech.vn", false);
        when(userRepository.findByEmail("other@ptech.vn")).thenReturn(Optional.of(other));
        assertEquals(ErrorCode.UNAUTHORIZED,
                assertThrows(AppException.class, () -> orderService.cancelMyOrder("o-1")).getErrorCode());

        // Already paid -> cannot cancel
        mockAuth("buyer@ptech.vn", false);
        when(userRepository.findByEmail("buyer@ptech.vn")).thenReturn(Optional.of(owner));
        order.setPaymentStatus(PaymentStatus.PAID);
        assertEquals(ErrorCode.ORDER_CANNOT_BE_CANCELLED,
                assertThrows(AppException.class, () -> orderService.cancelMyOrder("o-1")).getErrorCode());

        // Valid cancellation
        order.setPaymentStatus(PaymentStatus.PENDING);
        when(orderItemRepository.findAllByOrder_Id("o-1")).thenReturn(List.of(item));
        when(productVariantRepository.findByIdForUpdate("v-1")).thenReturn(Optional.of(variant));
        when(orderRepository.save(order)).thenReturn(order);
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc("o-1")).thenReturn(Optional.empty());

        OrderResponse res = orderService.cancelMyOrder("o-1");
        assertEquals(OrderStatus.CANCELLED, res.getStatus());
        assertEquals(5, variant.getStock());
        verify(voucherUsageRepository, atLeastOnce()).findByOrder_Id("o-1");
    }

    @Test
    void returnMyOrder_andCancelExpiredUnpaidVnpayOrders() {
        User owner = buildUser("u-1", "buyer@ptech.vn");
        Order order = buildOrder("o-1", owner, OrderStatus.DELIVERED, PaymentStatus.PAID);

        ProductVariant variant = new ProductVariant();
        variant.setId("v-1");
        variant.setSku("SKU-1");
        variant.setStock(1);
        OrderItem item = buildItem(order, variant, 1);

        mockAuth("buyer@ptech.vn", false);
        when(userRepository.findByEmail("buyer@ptech.vn")).thenReturn(Optional.of(owner));
        when(orderRepository.findById("o-1")).thenReturn(Optional.of(order));
        when(orderItemRepository.findAllByOrder_Id("o-1")).thenReturn(List.of(item));
        when(productVariantRepository.findByIdForUpdate("v-1")).thenReturn(Optional.of(variant));
        when(orderRepository.save(order)).thenReturn(order);
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc("o-1")).thenReturn(Optional.empty());

        OrderResponse returned = orderService.returnMyOrder("o-1",
                OrderReturnRequest.builder().reason("Defective").build());
        assertEquals(OrderStatus.RETURNED, returned.getStatus());
        assertTrue(order.getNote().contains("Defective"));
        assertEquals(2, variant.getStock());

        // Non-delivered cannot return
        assertEquals(ErrorCode.ORDER_CANNOT_BE_RETURNED,
                assertThrows(AppException.class, () -> orderService.returnMyOrder("o-1", null)).getErrorCode());

        // cancelExpiredUnpaidVnpayOrders
        Order expired = buildOrder("o-exp", owner, OrderStatus.PENDING, PaymentStatus.PENDING);
        expired.setNote("Existing note");
        when(orderRepository.findAllByPaymentMethodAndStatusAndPaymentStatusAndCreatedAtBefore(
                eq(PaymentMethod.VNPAY), eq(OrderStatus.PENDING), eq(PaymentStatus.PENDING), any()))
                .thenReturn(List.of(expired));
        when(orderItemRepository.findAllByOrder_Id("o-exp")).thenReturn(List.of(item));
        when(orderRepository.save(expired)).thenReturn(expired);

        int cancelled = orderService.cancelExpiredUnpaidVnpayOrders(15);
        assertEquals(1, cancelled);
        assertEquals(OrderStatus.CANCELLED, expired.getStatus());
        assertEquals(PaymentStatus.FAILED, expired.getPaymentStatus());
    }

    @Test
    void createWithVoucherAndTier_andInvalidStatusTransitionsAndRefundRevoke() {
        User owner = buildUser("u-1", "buyer@ptech.vn");
        mockAuth("buyer@ptech.vn", false);
        when(userRepository.findByEmail("buyer@ptech.vn")).thenReturn(Optional.of(owner));

        // Empty items & invalid quantity
        assertEquals(ErrorCode.ORDER_ITEMS_EMPTY,
                assertThrows(AppException.class, () -> orderService.create(
                        OrderCreationRequest.builder().items(List.of()).build())).getErrorCode());
        assertEquals(ErrorCode.INVALID_ORDER_QUANTITY,
                assertThrows(AppException.class, () -> orderService.create(
                        OrderCreationRequest.builder().items(List.of(
                                OrderItemRequest.builder().variantId("v-1").quantity(0).build())).build())).getErrorCode());

        // Valid create with voucher + tier discount + store pickup + cart sync
        Product product = new Product();
        product.setId("p-1");
        product.setName("Laptop");
        product.setStatus(ProductStatus.ACTIVE);

        ProductVariant variant = new ProductVariant();
        variant.setId("v-1");
        variant.setSku("SKU-1");
        variant.setProduct(product);
        variant.setPrice(new BigDecimal("10000000"));
        variant.setStock(5);

        Tier gold = new Tier();
        gold.setDiscountRate(new BigDecimal("5"));
        UserTier ut = new UserTier();
        ut.setTier(gold);

        Voucher voucher = new Voucher();
        voucher.setId("vou-1");
        voucher.setCode("SALE100");

        Cart cart = new Cart();
        cart.setId("cart-1");
        CartItem cartItem = new CartItem();
        cartItem.setId("ci-1");
        cartItem.setCart(cart);
        cartItem.setVariant(variant);
        cartItem.setQuantity(1);

        when(productVariantRepository.findByIdForUpdate("v-1")).thenReturn(Optional.of(variant));
        when(productRepository.findByIdAndStatus("p-1", ProductStatus.ACTIVE)).thenReturn(Optional.of(product));
        when(promotionService.calculateDiscountedPrice(variant)).thenReturn(new BigDecimal("10000000"));
        when(voucherRepository.findByCodeForUpdate("SALE100")).thenReturn(Optional.of(voucher));
        when(voucherService.calculateAndValidateForUser(voucher, "u-1", new BigDecimal("10000000")))
                .thenReturn(new BigDecimal("100000"));
        when(userTierRepository.findByUser_Id("u-1")).thenReturn(Optional.of(ut));
        when(orderRepository.existsByOrderCode(anyString())).thenReturn(false);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId("o-new");
            return o;
        });
        when(orderItemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));
        when(cartRepository.findByUser_Id("u-1")).thenReturn(Optional.of(cart));
        when(cartItemRepository.findAllByCart_IdAndVariant_IdIn(eq("cart-1"), anyCollection())).thenReturn(List.of(cartItem));
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc("o-new")).thenReturn(Optional.empty());

        OrderResponse created = orderService.create(OrderCreationRequest.builder()
                .paymentMethod(PaymentMethod.COD)
                .voucherCode("SALE100")
                .recipientName("Buyer")
                .recipientPhone("0912345678")
                .shippingAddress("Nhận tại cửa hàng - Trần Phú")
                .items(List.of(OrderItemRequest.builder().variantId("v-1").quantity(1).build()))
                .build());

        assertEquals(BigDecimal.ZERO, created.getShippingFee());
        assertEquals(new BigDecimal("600000.00"), created.getDiscountAmount());
        verify(voucherUsageRepository).save(any(VoucherUsage.class));
        verify(cartItemRepository).deleteAll(List.of(cartItem));

        // Status transitions: PAID -> REFUNDED revokes points; CANCELLED -> DELIVERED throws
        Order delivered = buildOrder("o-del", owner, OrderStatus.DELIVERED, PaymentStatus.PAID);
        when(orderRepository.findById("o-del")).thenReturn(Optional.of(delivered));
        when(orderItemRepository.findAllByOrder_Id("o-del")).thenReturn(List.of());
        when(orderRepository.save(delivered)).thenReturn(delivered);

        orderService.updateStatus("o-del", OrderStatusUpdateRequest.builder()
                .status(OrderStatus.RETURNED).paymentStatus(PaymentStatus.REFUNDED).build());
        verify(loyaltyPointService).revokePointsForOrder(delivered, null);

        // RETURNED cannot transition to DELIVERED
        assertEquals(ErrorCode.INVALID_ORDER_STATUS_TRANSITION,
                assertThrows(AppException.class, () -> orderService.updateStatus("o-del",
                        OrderStatusUpdateRequest.builder().status(OrderStatus.DELIVERED).build())).getErrorCode());
    }
}
