package com.ptechstore.backend_service.service.refund;

import com.ptechstore.backend_service.common.type.*;
import com.ptechstore.backend_service.dto.request.RefundRequestCreationRequest;
import com.ptechstore.backend_service.dto.request.RefundStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.RefundEligibilityResponse;
import com.ptechstore.backend_service.dto.response.RefundRequestResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.*;
import com.ptechstore.backend_service.repository.*;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RefundRequestServiceTest {

    @Mock RefundRequestRepository refundRequestRepository;
    @Mock OrderRepository orderRepository;
    @Mock OrderItemRepository orderItemRepository;
    @Mock PaymentRepository paymentRepository;
    @Mock ShipmentRepository shipmentRepository;
    @Mock UserRepository userRepository;
    @Mock ILoyaltyPointService loyaltyPointService;

    @InjectMocks RefundRequestService refundRequestService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(refundRequestService, "refundWindowDays", 7);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void mockUser(String email, boolean admin) {
        var authorities = admin
                ? List.of(new SimpleGrantedAuthority("ROLE_" + PredefinedRole.ADMIN_ROLE))
                : List.of(new SimpleGrantedAuthority("ROLE_" + PredefinedRole.USER_ROLE));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(email, null, authorities));
    }

    private User buildUser(String id, String email) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setFullName("Customer");
        u.setPhone("0912345678");
        return u;
    }

    private Order buildDeliveredOrder(User owner) {
        Order o = new Order();
        o.setId("ord-1");
        o.setOrderCode("ORD-001");
        o.setUser(owner);
        o.setStatus(OrderStatus.DELIVERED);
        o.setPaymentStatus(PaymentStatus.PAID);
        o.setPaymentMethod(PaymentMethod.VNPAY);
        o.setTotalAmount(new BigDecimal("10000000"));
        o.setRecipientPhone("0988888888");
        return o;
    }

    private Shipment buildShipment(LocalDateTime deliveredAt) {
        Shipment s = new Shipment();
        s.setId("sh-1");
        s.setStatus(ShipmentStatus.DELIVERED);
        s.setDeliveredAt(deliveredAt);
        return s;
    }

    @Test
    void checkEligibility_coversAllIneligibleBranchesAndEligible() {
        User user = buildUser("u-1", "u@ptech.vn");
        mockUser("u@ptech.vn", false);
        when(userRepository.findByEmail("u@ptech.vn")).thenReturn(Optional.of(user));

        // Blank code -> not found
        assertFalse(refundRequestService.checkEligibility("   ").isEligible());

        // Lowercase code -> fallback uppercase lookup; owned by someone else -> not found
        User other = buildUser("u-2", "other@ptech.vn");
        Order foreignOrder = buildDeliveredOrder(other);
        when(orderRepository.findByOrderCode("ord-001")).thenReturn(Optional.empty());
        when(orderRepository.findByOrderCode("ORD-001")).thenReturn(Optional.of(foreignOrder));
        assertEquals(ErrorCode.ORDER_NOT_EXISTED.name(),
                refundRequestService.checkEligibility("ord-001").getIneligibleCode());

        // Own order
        Order order = buildDeliveredOrder(user);
        when(orderRepository.findByOrderCode("ORD-001")).thenReturn(Optional.of(order));
        when(orderItemRepository.findAllByOrder_Id("ord-1")).thenReturn(List.of());

        // Active ticket already exists
        RefundRequest active = new RefundRequest();
        active.setTicketCode("REF-1");
        active.setStatus(RefundStatus.PENDING);
        when(refundRequestRepository.findFirstByOrder_IdAndStatusInOrderByCreatedAtDesc(eq("ord-1"), anyList()))
                .thenReturn(Optional.of(active));
        assertEquals(ErrorCode.REFUND_REQUEST_ALREADY_EXISTS.name(),
                refundRequestService.checkEligibility("ORD-001").getIneligibleCode());

        // Already refunded
        when(refundRequestRepository.findFirstByOrder_IdAndStatusInOrderByCreatedAtDesc(eq("ord-1"), anyList()))
                .thenReturn(Optional.empty());
        order.setPaymentStatus(PaymentStatus.REFUNDED);
        assertEquals(ErrorCode.REFUND_ORDER_ALREADY_REFUNDED.name(),
                refundRequestService.checkEligibility("ORD-001").getIneligibleCode());

        // Not delivered / unpaid
        order.setPaymentStatus(PaymentStatus.PENDING);
        assertEquals(ErrorCode.REFUND_ORDER_NOT_ELIGIBLE.name(),
                refundRequestService.checkEligibility("ORD-001").getIneligibleCode());

        // Delivery date missing
        order.setPaymentStatus(PaymentStatus.PAID);
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq("ord-1"), anyList())).thenReturn(Optional.empty());
        assertEquals(ErrorCode.REFUND_DELIVERY_DATE_MISSING.name(),
                refundRequestService.checkEligibility("ORD-001").getIneligibleCode());

        // Window expired (10 days ago)
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq("ord-1"), anyList())).thenReturn(Optional.of(buildShipment(LocalDateTime.now().minusDays(10))));
        assertEquals(ErrorCode.REFUND_WINDOW_EXPIRED.name(),
                refundRequestService.checkEligibility("ORD-001").getIneligibleCode());

        // Eligible (2 days ago)
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq("ord-1"), anyList())).thenReturn(Optional.of(buildShipment(LocalDateTime.now().minusDays(2))));
        RefundEligibilityResponse ok = refundRequestService.checkEligibility("ORD-001");
        assertTrue(ok.isEligible());
        assertTrue(ok.getDaysRemaining() >= 4);
    }

    @Test
    void create_validAndValidationErrors() {
        User user = buildUser("u-1", "u@ptech.vn");
        Order order = buildDeliveredOrder(user);
        mockUser("u@ptech.vn", false);

        when(userRepository.findByEmail("u@ptech.vn")).thenReturn(Optional.of(user));
        when(orderRepository.findByOrderCode("ORD-001")).thenReturn(Optional.of(order));
        when(orderItemRepository.findAllByOrder_Id("ord-1")).thenReturn(List.of());
        when(refundRequestRepository.findFirstByOrder_IdAndStatusInOrderByCreatedAtDesc(eq("ord-1"), anyList()))
                .thenReturn(Optional.empty());
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq("ord-1"), anyList())).thenReturn(Optional.of(buildShipment(LocalDateTime.now().minusDays(1))));

        // Invalid phone
        RefundRequestCreationRequest badPhone = RefundRequestCreationRequest.builder()
                .orderCode("ORD-001").contactPhone("abc").reason("Faulty").build();
        assertEquals(ErrorCode.PHONE_INVALID,
                assertThrows(AppException.class, () -> refundRequestService.create(badPhone)).getErrorCode());

        // Blank reason
        RefundRequestCreationRequest badReason = RefundRequestCreationRequest.builder()
                .orderCode("ORD-001").contactPhone("0912.345.678").reason("   ").build();
        assertEquals(ErrorCode.REFUND_REASON_REQUIRED,
                assertThrows(AppException.class, () -> refundRequestService.create(badReason)).getErrorCode());

        // Valid creation
        Payment payment = new Payment();
        payment.setId("pay-1");
        payment.setTransactionCode("TXN-1");
        when(paymentRepository.findFirstByOrder_IdAndStatusOrderByPaidAtDesc("ord-1", PaymentStatus.PAID))
                .thenReturn(Optional.of(payment));
        when(refundRequestRepository.existsByTicketCode(anyString())).thenReturn(false);
        when(refundRequestRepository.save(any(RefundRequest.class))).thenAnswer(inv -> {
            RefundRequest r = inv.getArgument(0);
            r.setId("ref-1");
            return r;
        });

        RefundRequestCreationRequest okReq = RefundRequestCreationRequest.builder()
                .orderCode("ORD-001").contactPhone("0912 345 678").reason("Màn hình lỗi").build();
        RefundRequestResponse res = refundRequestService.create(okReq);
        assertEquals("ref-1", res.getId());
        assertEquals("0912345678", res.getContactPhone());
        assertEquals(RefundStatus.PENDING, res.getStatus());
    }

    @Test
    void queriesUpdateStatusAndCancelMyRequest_coverAllBranches() {
        User owner = buildUser("u-1", "u@ptech.vn");
        User other = buildUser("u-2", "other@ptech.vn");
        Order order = buildDeliveredOrder(owner);

        RefundRequest ticket = new RefundRequest();
        ticket.setId("ref-1");
        ticket.setTicketCode("REF-2026-1");
        ticket.setOrder(order);
        ticket.setUser(owner);
        ticket.setStatus(RefundStatus.PENDING);

        when(orderItemRepository.findAllByOrder_Id("ord-1")).thenReturn(List.of());
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq("ord-1"), anyList())).thenReturn(Optional.empty());

        // getMyRequests
        mockUser("u@ptech.vn", false);
        when(userRepository.findByEmail("u@ptech.vn")).thenReturn(Optional.of(owner));
        when(refundRequestRepository.findAllByUser_IdOrderByCreatedAtDesc("u-1")).thenReturn(List.of(ticket));
        assertEquals(1, refundRequestService.getMyRequests().size());

        // getAll (null and filtered)
        when(refundRequestRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(ticket));
        when(refundRequestRepository.findAllByStatusOrderByCreatedAtDesc(RefundStatus.PENDING)).thenReturn(List.of(ticket));
        assertEquals(1, refundRequestService.getAll(null).size());
        assertEquals(1, refundRequestService.getAll(RefundStatus.PENDING).size());

        // getById: owner OK, other unauthorized, admin OK
        when(refundRequestRepository.findById("ref-1")).thenReturn(Optional.of(ticket));
        assertEquals("ref-1", refundRequestService.getById("ref-1").getId());

        mockUser("other@ptech.vn", false);
        when(userRepository.findByEmail("other@ptech.vn")).thenReturn(Optional.of(other));
        assertEquals(ErrorCode.UNAUTHORIZED,
                assertThrows(AppException.class, () -> refundRequestService.getById("ref-1")).getErrorCode());

        mockUser("admin@ptech.vn", true);
        assertEquals("ref-1", refundRequestService.getById("ref-1").getId());

        // updateStatus: PENDING -> APPROVED, invalid APPROVED -> PENDING
        when(refundRequestRepository.save(ticket)).thenReturn(ticket);
        RefundRequestResponse approved = refundRequestService.updateStatus("ref-1",
                RefundStatusUpdateRequest.builder().status(RefundStatus.APPROVED).adminNote("OK").build());
        assertEquals(RefundStatus.APPROVED, approved.getStatus());

        assertEquals(ErrorCode.INVALID_REFUND_STATUS_TRANSITION,
                assertThrows(AppException.class, () -> refundRequestService.updateStatus("ref-1",
                        RefundStatusUpdateRequest.builder().status(RefundStatus.PENDING).build())).getErrorCode());

        // cancelMyRequest: non-pending fails, other user fails, pending owner succeeds
        mockUser("u@ptech.vn", false);
        assertEquals(ErrorCode.INVALID_REFUND_STATUS_TRANSITION,
                assertThrows(AppException.class, () -> refundRequestService.cancelMyRequest("ref-1")).getErrorCode());

        ticket.setStatus(RefundStatus.PENDING);
        mockUser("other@ptech.vn", false);
        assertEquals(ErrorCode.UNAUTHORIZED,
                assertThrows(AppException.class, () -> refundRequestService.cancelMyRequest("ref-1")).getErrorCode());

        mockUser("u@ptech.vn", false);
        RefundRequestResponse cancelled = refundRequestService.cancelMyRequest("ref-1");
        assertEquals(RefundStatus.CANCELLED, cancelled.getStatus());
    }
}
