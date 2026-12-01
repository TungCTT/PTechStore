package com.ptechstore.backend_service.service.order;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.ProductStatus;
import com.ptechstore.backend_service.dto.request.OrderCreationRequest;
import com.ptechstore.backend_service.dto.request.OrderItemRequest;
import com.ptechstore.backend_service.dto.response.OrderResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.model.ProductVariant;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.producer.EmailProducer;
import com.ptechstore.backend_service.repository.CartItemRepository;
import com.ptechstore.backend_service.repository.CartRepository;
import com.ptechstore.backend_service.repository.OrderItemRepository;
import com.ptechstore.backend_service.repository.OrderRepository;
import com.ptechstore.backend_service.repository.ProductRepository;
import com.ptechstore.backend_service.repository.ProductVariantRepository;
import com.ptechstore.backend_service.repository.ShipmentRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.repository.UserTierRepository;
import com.ptechstore.backend_service.repository.VoucherRepository;
import com.ptechstore.backend_service.repository.VoucherUsageRepository;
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
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceSecurityTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderItemRepository orderItemRepository;
    @Mock
    private ProductVariantRepository productVariantRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private ShipmentRepository shipmentRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private UserTierRepository userTierRepository;
    @Mock
    private CartRepository cartRepository;
    @Mock
    private CartItemRepository cartItemRepository;
    @Mock
    private VoucherRepository voucherRepository;
    @Mock
    private VoucherUsageRepository voucherUsageRepository;
    @Mock
    private IPromotionService promotionService;
    @Mock
    private VoucherService voucherService;
    @Mock
    private ILoyaltyPointService loyaltyPointService;
    @Mock
    private EmailProducer emailProducer;

    @InjectMocks
    private OrderService orderService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private void authenticateAs(String email, String role) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        email,
                        null,
                        List.of(new SimpleGrantedAuthority(role))
                )
        );
    }

    private User stubActiveProductAndVariant(String userId, String email, String variantId, BigDecimal unitPrice, int stock) {
        User user = new User();
        user.setId(userId);
        user.setEmail(email);
        user.setFullName("Nguyen Van A");

        Product product = new Product();
        product.setId("prod-1");
        product.setName("Chuột không dây");
        product.setStatus(ProductStatus.ACTIVE);

        ProductVariant variant = new ProductVariant();
        variant.setId(variantId);
        variant.setSku("MOUSE-BLK");
        variant.setProduct(product);
        variant.setPrice(unitPrice);
        variant.setStock(stock);

        when(productVariantRepository.findByIdForUpdate(variantId)).thenReturn(Optional.of(variant));
        when(productRepository.findByIdAndStatus("prod-1", ProductStatus.ACTIVE)).thenReturn(Optional.of(product));
        when(promotionService.calculateDiscountedPrice(variant)).thenReturn(unitPrice);
        when(productVariantRepository.saveAll(anyCollection()))
                .thenAnswer(inv -> new java.util.ArrayList<>((java.util.Collection<ProductVariant>) inv.getArgument(0)));
        when(orderRepository.existsByOrderCode(anyString())).thenReturn(false);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId("order-created-1");
            return o;
        });
        when(orderItemRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));
        when(cartRepository.findByUser_Id(user.getId())).thenReturn(Optional.empty());
        when(voucherUsageRepository.findByOrder_Id("order-created-1")).thenReturn(Optional.empty());
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq("order-created-1"), anyCollection())).thenReturn(Optional.empty());
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc("order-created-1"))
                .thenReturn(Optional.empty());

        return user;
    }

    @Test
    void create_asNonAdminWithSpoofedDiscountAndShipping_ignoresClientValuesAndChargesStandardShipping() {
        User user = stubActiveProductAndVariant("user-1", "customer@ptechstore.com", "var-1", new BigDecimal("200000"), 10);
        authenticateAs(user.getEmail(), "ROLE_USER");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(userTierRepository.findByUser_Id(user.getId())).thenReturn(Optional.empty());

        OrderCreationRequest request = OrderCreationRequest.builder()
                .paymentMethod(PaymentMethod.COD)
                .recipientName("Nguyen Van A")
                .recipientPhone("0912345678")
                .shippingAddress("123 Nguyen Trai, Ha Noi")
                .discountAmount(new BigDecimal("200000"))
                .shippingFee(BigDecimal.ZERO)
                .items(List.of(OrderItemRequest.builder().variantId("var-1").quantity(1).build()))
                .build();

        OrderResponse response = orderService.create(request);

        assertEquals(0, BigDecimal.ZERO.compareTo(response.getDiscountAmount()));
        assertEquals(0, new BigDecimal("30000").compareTo(response.getShippingFee()));
        assertEquals(0, new BigDecimal("230000").compareTo(response.getTotalAmount()));
        verify(emailProducer).sendOrderCreatedEmailEvent(any(Order.class), anyList());
    }

    @Test
    void create_asNonAdminWithStorePickupAndLowSubtotal_chargesZeroShipping() {
        User user = stubActiveProductAndVariant("user-1", "customer@ptechstore.com", "var-1", new BigDecimal("200000"), 10);
        authenticateAs(user.getEmail(), "ROLE_USER");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(userTierRepository.findByUser_Id(user.getId())).thenReturn(Optional.empty());

        OrderCreationRequest request = OrderCreationRequest.builder()
                .paymentMethod(PaymentMethod.COD)
                .recipientName("Nguyen Van A")
                .recipientPhone("0912345678")
                .shippingAddress("Nhận tại cửa hàng: Trần Phú, Hà Đông, Hà Nội")
                .items(List.of(OrderItemRequest.builder().variantId("var-1").quantity(1).build()))
                .build();

        OrderResponse response = orderService.create(request);

        assertEquals(0, BigDecimal.ZERO.compareTo(response.getShippingFee()));
        assertEquals(0, new BigDecimal("200000").compareTo(response.getTotalAmount()));
    }

    @Test
    void create_asNonAdminWithDeliveryAtFreeShipThreshold_chargesZeroShipping() {
        User user = stubActiveProductAndVariant("user-1", "customer@ptechstore.com", "var-1", new BigDecimal("300000"), 10);
        authenticateAs(user.getEmail(), "ROLE_USER");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(userTierRepository.findByUser_Id(user.getId())).thenReturn(Optional.empty());

        OrderCreationRequest request = OrderCreationRequest.builder()
                .paymentMethod(PaymentMethod.COD)
                .recipientName("Nguyen Van A")
                .recipientPhone("0912345678")
                .shippingAddress("123 Nguyen Trai, Ha Noi")
                .shippingFee(new BigDecimal("30000"))
                .items(List.of(OrderItemRequest.builder().variantId("var-1").quantity(1).build()))
                .build();

        OrderResponse response = orderService.create(request);

        assertEquals(0, BigDecimal.ZERO.compareTo(response.getShippingFee()));
        assertEquals(0, new BigDecimal("300000").compareTo(response.getTotalAmount()));
    }

    @Test
    void create_asAdminWithExplicitDiscountAndShipping_honorsAdminValues() {
        User admin = stubActiveProductAndVariant("admin-1", "admin@ptechstore.com", "var-1", new BigDecimal("200000"), 10);
        authenticateAs(admin.getEmail(), "ROLE_ADMIN");
        when(userRepository.findByEmail(admin.getEmail())).thenReturn(Optional.of(admin));

        OrderCreationRequest request = OrderCreationRequest.builder()
                .paymentMethod(PaymentMethod.COD)
                .recipientName("Nguyen Van A")
                .recipientPhone("0912345678")
                .shippingAddress("123 Nguyen Trai, Ha Noi")
                .discountAmount(new BigDecimal("50000"))
                .shippingFee(new BigDecimal("15000"))
                .items(List.of(OrderItemRequest.builder().variantId("var-1").quantity(1).build()))
                .build();

        OrderResponse response = orderService.create(request);

        assertEquals(0, new BigDecimal("50000").compareTo(response.getDiscountAmount()));
        assertEquals(0, new BigDecimal("15000").compareTo(response.getShippingFee()));
        assertEquals(0, new BigDecimal("165000").compareTo(response.getTotalAmount()));
    }

    @Test
    void cancelMyOrder_whenOrderAlreadyPaid_throwsOrderCannotBeCancelled() {
        User user = new User();
        user.setId("user-1");
        user.setEmail("customer@ptechstore.com");

        Order order = new Order();
        order.setId("order-1");
        order.setOrderCode("ORD-20261202-000001");
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentMethod(PaymentMethod.VNPAY);
        order.setPaymentStatus(PaymentStatus.PAID);

        authenticateAs(user.getEmail(), "ROLE_USER");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(orderRepository.findById("order-1")).thenReturn(Optional.of(order));

        AppException ex = assertThrows(AppException.class, () -> orderService.cancelMyOrder("order-1"));
        assertEquals(ErrorCode.ORDER_CANNOT_BE_CANCELLED, ex.getErrorCode());
        verify(orderRepository, never()).save(any());
        verify(productVariantRepository, never()).saveAll(any());
        verifyNoInteractions(emailProducer);
    }
}
