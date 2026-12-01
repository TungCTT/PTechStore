package com.ptechstore.backend_service.service.order;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.ShipmentStatus;
import com.ptechstore.backend_service.dto.request.OrderReturnRequest;
import com.ptechstore.backend_service.dto.request.OrderStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.OrderResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.Shipment;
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
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceShipmentTest {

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

    private Order buildOrder(String id, String orderCode, OrderStatus status, String shippingAddress) {
        User user = new User();
        user.setId("user-1");
        user.setEmail("customer@ptechstore.com");
        user.setFullName("Nguyen Van A");

        Order order = new Order();
        order.setId(id);
        order.setOrderCode(orderCode);
        order.setUser(user);
        order.setStatus(status);
        order.setPaymentMethod(PaymentMethod.COD);
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.setTotalAmount(new BigDecimal("15000000"));
        order.setRecipientName("Nguyen Van A");
        order.setRecipientPhone("0912345678");
        order.setShippingAddress(shippingAddress);
        return order;
    }

    private void stubSavedOrderAndEmptyRelations(Order order) {
        when(orderRepository.findById(order.getId())).thenReturn(Optional.of(order));
        when(orderItemRepository.findAllByOrder_Id(order.getId())).thenReturn(List.of());
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
        when(voucherUsageRepository.findByOrder_Id(order.getId())).thenReturn(Optional.empty());
    }

    @Test
    void updateStatusToShipped_createsShipmentWithCarrierTrackingAndShippedAt() {
        Order order = buildOrder("order-1", "ORD-20261124-000001", OrderStatus.PROCESSING, "123 Nguyen Trai, Ha Noi");
        stubSavedOrderAndEmptyRelations(order);

        AtomicReference<Shipment> persisted = new AtomicReference<>();
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(order.getId()))
                .thenAnswer(inv -> Optional.ofNullable(persisted.get()));
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> {
            Shipment s = inv.getArgument(0);
            persisted.set(s);
            return s;
        });
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq(order.getId()), anyCollection()))
                .thenReturn(Optional.empty());

        OrderStatusUpdateRequest request = OrderStatusUpdateRequest.builder()
                .status(OrderStatus.SHIPPED)
                .carrier("GHN")
                .trackingCode("GHN-998877")
                .build();

        OrderResponse response = orderService.updateStatus(order.getId(), request);

        Shipment savedShipment = persisted.get();
        assertNotNull(savedShipment);
        assertEquals(ShipmentStatus.SHIPPED, savedShipment.getStatus());
        assertEquals("GHN", savedShipment.getCarrier());
        assertEquals("GHN-998877", savedShipment.getTrackingCode());
        assertNotNull(savedShipment.getShippedAt());
        assertNull(savedShipment.getDeliveredAt());

        assertEquals(ShipmentStatus.SHIPPED, response.getShipmentStatus());
        assertEquals("GHN", response.getCarrier());
        assertEquals("GHN-998877", response.getTrackingCode());
        assertEquals(savedShipment.getShippedAt(), response.getShippedAt());
        assertNull(response.getDeliveredAt());
        verify(loyaltyPointService, never()).awardPointsForOrder(any());
        verify(emailProducer, never()).sendOrderPaidEmailEvent(any(), any());
    }

    @Test
    void updateStatusFromShippedToDelivered_updatesExistingShipmentPreservesShippedAtAndSetsDeliveredAt() {
        Order order = buildOrder("order-2", "ORD-20261124-000002", OrderStatus.SHIPPED, "45 Le Loi, TP HCM");
        stubSavedOrderAndEmptyRelations(order);

        LocalDateTime originalShippedAt = LocalDateTime.of(2026, 11, 20, 9, 30);
        Shipment existingShipment = new Shipment();
        existingShipment.setId("ship-2");
        existingShipment.setOrder(order);
        existingShipment.setCarrier("GHTK");
        existingShipment.setTrackingCode("GHTK-112233");
        existingShipment.setStatus(ShipmentStatus.SHIPPED);
        existingShipment.setShippedAt(originalShippedAt);

        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(order.getId()))
                .thenReturn(Optional.of(existingShipment));
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq(order.getId()), anyCollection()))
                .thenAnswer(inv -> existingShipment.getDeliveredAt() != null
                        ? Optional.of(existingShipment)
                        : Optional.empty());

        OrderStatusUpdateRequest request = OrderStatusUpdateRequest.builder()
                .status(OrderStatus.DELIVERED)
                .build();

        OrderResponse response = orderService.updateStatus(order.getId(), request);

        assertEquals(ShipmentStatus.DELIVERED, existingShipment.getStatus());
        assertEquals(originalShippedAt, existingShipment.getShippedAt());
        assertNotNull(existingShipment.getDeliveredAt());
        assertEquals(PaymentStatus.PAID, response.getPaymentStatus());
        assertEquals(ShipmentStatus.DELIVERED, response.getShipmentStatus());
        assertEquals("GHTK", response.getCarrier());
        assertEquals(originalShippedAt, response.getShippedAt());
        assertEquals(existingShipment.getDeliveredAt(), response.getDeliveredAt());
        verify(loyaltyPointService).awardPointsForOrder(order);
        verify(emailProducer).sendOrderPaidEmailEvent(order, null);
    }

    @Test
    void updateStatusDirectConfirmedToDeliveredForStorePickup_createsStorePickupShipment() {
        Order order = buildOrder(
                "order-3",
                "ORD-20261124-000003",
                OrderStatus.CONFIRMED,
                "Nhận tại cửa hàng: Trần Phú, Hà Đông, Hà Nội"
        );
        stubSavedOrderAndEmptyRelations(order);

        AtomicReference<Shipment> persisted = new AtomicReference<>();
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(order.getId()))
                .thenAnswer(inv -> Optional.ofNullable(persisted.get()));
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> {
            Shipment s = inv.getArgument(0);
            persisted.set(s);
            return s;
        });
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq(order.getId()), anyCollection()))
                .thenAnswer(inv -> {
                    Shipment s = persisted.get();
                    return s != null && s.getDeliveredAt() != null ? Optional.of(s) : Optional.empty();
                });

        OrderStatusUpdateRequest request = OrderStatusUpdateRequest.builder()
                .status(OrderStatus.DELIVERED)
                .build();

        OrderResponse response = orderService.updateStatus(order.getId(), request);

        Shipment savedShipment = persisted.get();
        assertNotNull(savedShipment);
        assertEquals("STORE_PICKUP", savedShipment.getCarrier());
        assertEquals(ShipmentStatus.DELIVERED, savedShipment.getStatus());
        assertNotNull(savedShipment.getShippedAt());
        assertNotNull(savedShipment.getDeliveredAt());

        assertEquals("STORE_PICKUP", response.getCarrier());
        assertEquals(ShipmentStatus.DELIVERED, response.getShipmentStatus());
        assertEquals(savedShipment.getDeliveredAt(), response.getDeliveredAt());
        verify(loyaltyPointService).awardPointsForOrder(order);
        verify(emailProducer).sendOrderPaidEmailEvent(order, null);
    }

    @Test
    void updateStatusAgainOnDeliveredOrder_doesNotOverwriteExistingDeliveredAt() {
        Order order = buildOrder("order-4", "ORD-20261124-000004", OrderStatus.DELIVERED, "100 Cau Giay, Ha Noi");
        order.setPaymentMethod(PaymentMethod.VNPAY);
        order.setPaymentStatus(PaymentStatus.PENDING);
        stubSavedOrderAndEmptyRelations(order);

        LocalDateTime originalShippedAt = LocalDateTime.of(2026, 11, 15, 8, 0);
        LocalDateTime originalDeliveredAt = LocalDateTime.of(2026, 11, 16, 14, 30);

        Shipment existingShipment = new Shipment();
        existingShipment.setId("ship-4");
        existingShipment.setOrder(order);
        existingShipment.setCarrier("STANDARD_DELIVERY");
        existingShipment.setStatus(ShipmentStatus.DELIVERED);
        existingShipment.setShippedAt(originalShippedAt);
        existingShipment.setDeliveredAt(originalDeliveredAt);

        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(order.getId()))
                .thenReturn(Optional.of(existingShipment));
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq(order.getId()), anyCollection()))
                .thenReturn(Optional.of(existingShipment));

        OrderStatusUpdateRequest request = OrderStatusUpdateRequest.builder()
                .status(OrderStatus.DELIVERED)
                .paymentStatus(PaymentStatus.PAID)
                .build();

        OrderResponse response = orderService.updateStatus(order.getId(), request);

        assertEquals(originalDeliveredAt, existingShipment.getDeliveredAt());
        assertEquals(originalShippedAt, existingShipment.getShippedAt());
        assertEquals(PaymentStatus.PAID, response.getPaymentStatus());
        assertEquals(originalDeliveredAt, response.getDeliveredAt());
        verify(loyaltyPointService).awardPointsForOrder(order);
        verify(emailProducer).sendOrderPaidEmailEvent(order, null);
    }

    @Test
    void updateStatusToReturnedAndReturnMyOrder_setShipmentReturnedWhilePreservingDeliveredAt() {
        LocalDateTime deliveredAt = LocalDateTime.of(2026, 11, 18, 16, 45);
        LocalDateTime shippedAt = LocalDateTime.of(2026, 11, 17, 10, 0);

        // Case 1: admin updateStatus -> RETURNED
        Order adminOrder = buildOrder("order-5a", "ORD-20261124-00005A", OrderStatus.DELIVERED, "10 Kim Ma, Ha Noi");
        stubSavedOrderAndEmptyRelations(adminOrder);

        Shipment adminShipment = new Shipment();
        adminShipment.setId("ship-5a");
        adminShipment.setOrder(adminOrder);
        adminShipment.setCarrier("GHN");
        adminShipment.setStatus(ShipmentStatus.DELIVERED);
        adminShipment.setShippedAt(shippedAt);
        adminShipment.setDeliveredAt(deliveredAt);

        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(adminOrder.getId()))
                .thenReturn(Optional.of(adminShipment));
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq(adminOrder.getId()), anyCollection()))
                .thenReturn(Optional.of(adminShipment));

        OrderResponse adminResponse = orderService.updateStatus(
                adminOrder.getId(),
                OrderStatusUpdateRequest.builder().status(OrderStatus.RETURNED).build()
        );

        assertEquals(ShipmentStatus.RETURNED, adminShipment.getStatus());
        assertEquals(deliveredAt, adminShipment.getDeliveredAt());
        assertEquals(shippedAt, adminShipment.getShippedAt());
        assertEquals(deliveredAt, adminResponse.getDeliveredAt());

        // Case 2: customer returnMyOrder
        Order customerOrder = buildOrder("order-5b", "ORD-20261124-00005B", OrderStatus.DELIVERED, "20 Chua Boc, Ha Noi");
        stubSavedOrderAndEmptyRelations(customerOrder);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        customerOrder.getUser().getEmail(),
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_USER"))
                )
        );
        when(userRepository.findByEmail(customerOrder.getUser().getEmail()))
                .thenReturn(Optional.of(customerOrder.getUser()));

        Shipment customerShipment = new Shipment();
        customerShipment.setId("ship-5b");
        customerShipment.setOrder(customerOrder);
        customerShipment.setCarrier("STANDARD_DELIVERY");
        customerShipment.setStatus(ShipmentStatus.DELIVERED);
        customerShipment.setShippedAt(shippedAt);
        customerShipment.setDeliveredAt(deliveredAt);

        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(customerOrder.getId()))
                .thenReturn(Optional.of(customerShipment));
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq(customerOrder.getId()), anyCollection()))
                .thenReturn(Optional.of(customerShipment));

        OrderResponse customerResponse = orderService.returnMyOrder(
                customerOrder.getId(),
                OrderReturnRequest.builder().reason("Loi man hinh").build()
        );

        assertEquals(OrderStatus.RETURNED, customerResponse.getStatus());
        assertEquals(ShipmentStatus.RETURNED, customerShipment.getStatus());
        assertEquals(deliveredAt, customerShipment.getDeliveredAt());
        assertEquals(deliveredAt, customerResponse.getDeliveredAt());
    }

    @Test
    @SuppressWarnings("unchecked")
    void getByOrderCode_queriesDeliveredShipmentWhenOrderHasMultipleShipments() {
        Order order = buildOrder("order-6", "ORD-20261124-000006", OrderStatus.DELIVERED, "88 Lang Ha, Ha Noi");

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        order.getUser().getEmail(),
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_USER"))
                )
        );
        when(userRepository.findByEmail(order.getUser().getEmail())).thenReturn(Optional.of(order.getUser()));
        when(orderRepository.findByOrderCode(order.getOrderCode())).thenReturn(Optional.of(order));
        when(orderItemRepository.findAllByOrder_Id(order.getId())).thenReturn(List.of());
        when(voucherUsageRepository.findByOrder_Id(order.getId())).thenReturn(Optional.empty());

        LocalDateTime expectedDeliveredAt = LocalDateTime.of(2026, 11, 21, 11, 15);
        Shipment deliveredShipment = new Shipment();
        deliveredShipment.setId("ship-delivered");
        deliveredShipment.setOrder(order);
        deliveredShipment.setCarrier("VNPOST");
        deliveredShipment.setTrackingCode("VNP-002");
        deliveredShipment.setStatus(ShipmentStatus.DELIVERED);
        deliveredShipment.setShippedAt(LocalDateTime.of(2026, 11, 20, 8, 0));
        deliveredShipment.setDeliveredAt(expectedDeliveredAt);

        Shipment latestOtherShipment = new Shipment();
        latestOtherShipment.setId("ship-failed-followup");
        latestOtherShipment.setOrder(order);
        latestOtherShipment.setCarrier("VNPOST");
        latestOtherShipment.setTrackingCode("VNP-003");
        latestOtherShipment.setStatus(ShipmentStatus.FAILED);
        latestOtherShipment.setDeliveredAt(null);

        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq(order.getId()), anyCollection()))
                .thenReturn(Optional.of(deliveredShipment));
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(order.getId()))
                .thenReturn(Optional.of(latestOtherShipment));

        OrderResponse response = orderService.getByOrderCode(order.getOrderCode());

        ArgumentCaptor<Collection<ShipmentStatus>> statusesCaptor = ArgumentCaptor.forClass(Collection.class);
        verify(shipmentRepository).findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq(order.getId()), statusesCaptor.capture());

        assertTrue(statusesCaptor.getValue().contains(ShipmentStatus.DELIVERED));
        assertTrue(statusesCaptor.getValue().contains(ShipmentStatus.RETURNED));
        assertEquals(expectedDeliveredAt, response.getDeliveredAt());
        assertEquals(ShipmentStatus.FAILED, response.getShipmentStatus());
        assertEquals("VNP-003", response.getTrackingCode());
    }

    @Test
    void updateStatus_unpaidVnpayToProcessingShippedOrDelivered_throwsOrderPaymentRequired() {
        for (PaymentStatus unpaidStatus : List.of(PaymentStatus.PENDING, PaymentStatus.FAILED)) {
            for (OrderStatus target : List.of(OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED)) {
                Order order = buildOrder("order-vnpay-" + unpaidStatus + "-" + target,
                        "ORD-20261202-000100", OrderStatus.PENDING, "123 Nguyen Trai, Ha Noi");
                order.setPaymentMethod(PaymentMethod.VNPAY);
                order.setPaymentStatus(unpaidStatus);

                when(orderRepository.findById(order.getId())).thenReturn(Optional.of(order));
                when(orderItemRepository.findAllByOrder_Id(order.getId())).thenReturn(List.of());

                OrderStatusUpdateRequest request = OrderStatusUpdateRequest.builder()
                        .status(target)
                        .build();

                AppException ex = assertThrows(AppException.class,
                        () -> orderService.updateStatus(order.getId(), request));
                assertEquals(ErrorCode.ORDER_PAYMENT_REQUIRED, ex.getErrorCode());
            }
        }

        verify(orderRepository, never()).save(any());
        verify(shipmentRepository, never()).save(any());
        verify(loyaltyPointService, never()).awardPointsForOrder(any());
        verify(emailProducer, never()).sendOrderPaidEmailEvent(any(), any());
    }

    @Test
    void updateStatus_paidVnpayToShipped_createsShipmentWithoutDuplicateLoyaltyOrEmail() {
        Order order = buildOrder("order-vnpay-paid", "ORD-20261202-000101",
                OrderStatus.CONFIRMED, "123 Nguyen Trai, Ha Noi");
        order.setPaymentMethod(PaymentMethod.VNPAY);
        order.setPaymentStatus(PaymentStatus.PAID);
        stubSavedOrderAndEmptyRelations(order);

        AtomicReference<Shipment> persisted = new AtomicReference<>();
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc(order.getId()))
                .thenAnswer(inv -> Optional.ofNullable(persisted.get()));
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> {
            Shipment s = inv.getArgument(0);
            persisted.set(s);
            return s;
        });
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq(order.getId()), anyCollection())).thenReturn(Optional.empty());

        OrderStatusUpdateRequest request = OrderStatusUpdateRequest.builder()
                .status(OrderStatus.SHIPPED)
                .carrier("GHN")
                .trackingCode("GHN-123")
                .build();

        OrderResponse response = orderService.updateStatus(order.getId(), request);

        Shipment savedShipment = persisted.get();
        assertNotNull(savedShipment);
        assertEquals(ShipmentStatus.SHIPPED, savedShipment.getStatus());
        assertEquals("GHN", savedShipment.getCarrier());
        assertEquals("GHN-123", savedShipment.getTrackingCode());
        assertNotNull(savedShipment.getShippedAt());

        assertEquals(ShipmentStatus.SHIPPED, response.getShipmentStatus());
        assertEquals("GHN", response.getCarrier());
        assertEquals("GHN-123", response.getTrackingCode());
        verify(loyaltyPointService, never()).awardPointsForOrder(any());
        verify(emailProducer, never()).sendOrderPaidEmailEvent(any(), any());
    }
}
