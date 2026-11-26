package com.ptechstore.backend_service.service.refund;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.RefundStatus;
import com.ptechstore.backend_service.dto.request.RefundStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.RefundRequestResponse;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.Payment;
import com.ptechstore.backend_service.model.RefundRequest;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.OrderItemRepository;
import com.ptechstore.backend_service.repository.OrderRepository;
import com.ptechstore.backend_service.repository.PaymentRepository;
import com.ptechstore.backend_service.repository.RefundRequestRepository;
import com.ptechstore.backend_service.repository.ShipmentRepository;
import com.ptechstore.backend_service.repository.UserRepository;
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

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RefundRequestServiceLoyaltyTest {

    @Mock
    private RefundRequestRepository refundRequestRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderItemRepository orderItemRepository;
    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private ShipmentRepository shipmentRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ILoyaltyPointService loyaltyPointService;

    @InjectMocks
    private RefundRequestService refundRequestService;

    @BeforeEach
    void setUpAuth() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "admin@ptechstore.com",
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
                )
        );
    }

    @AfterEach
    void clearAuth() {
        SecurityContextHolder.clearContext();
    }

    private RefundRequest buildRefundRequest(RefundStatus status) {
        User user = new User();
        user.setId("user-1");
        user.setFullName("Nguyen Van A");
        user.setEmail("customer@ptechstore.com");

        Order order = new Order();
        order.setId("order-1");
        order.setOrderCode("ORD-20261126-000001");
        order.setUser(user);
        order.setStatus(OrderStatus.DELIVERED);
        order.setPaymentStatus(PaymentStatus.PAID);
        order.setPaymentMethod(PaymentMethod.VNPAY);
        order.setTotalAmount(new BigDecimal("25000000"));

        Payment payment = new Payment();
        payment.setId("pay-1");
        payment.setOrder(order);
        payment.setStatus(PaymentStatus.PAID);

        RefundRequest refundRequest = new RefundRequest();
        refundRequest.setId("ref-1");
        refundRequest.setTicketCode("REF-20261126-000001");
        refundRequest.setOrder(order);
        refundRequest.setPayment(payment);
        refundRequest.setUser(user);
        refundRequest.setRefundAmount(order.getTotalAmount());
        refundRequest.setPaymentMethod(PaymentMethod.VNPAY);
        refundRequest.setContactPhone("0912345678");
        refundRequest.setReason("Loi man hinh");
        refundRequest.setStatus(status);
        return refundRequest;
    }

    @Test
    void updateStatus_pendingToApproved_doesNotRevokePoints() {
        RefundRequest refundRequest = buildRefundRequest(RefundStatus.PENDING);

        when(refundRequestRepository.findById("ref-1")).thenReturn(Optional.of(refundRequest));
        when(refundRequestRepository.save(any(RefundRequest.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderItemRepository.findAllByOrder_Id("order-1")).thenReturn(List.of());
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq("order-1"), anyCollection())).thenReturn(Optional.empty());

        RefundRequestResponse response = refundRequestService.updateStatus(
                "ref-1",
                RefundStatusUpdateRequest.builder().status(RefundStatus.APPROVED).build()
        );

        assertEquals(RefundStatus.APPROVED, response.getStatus());
        verify(loyaltyPointService, never()).revokePointsForOrder(any(), any());
    }

    @Test
    void updateStatus_approvedToRefunded_revokesPointsOnce() {
        RefundRequest refundRequest = buildRefundRequest(RefundStatus.APPROVED);
        Order order = refundRequest.getOrder();

        when(refundRequestRepository.findById("ref-1")).thenReturn(Optional.of(refundRequest));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(shipmentRepository.findFirstByOrder_IdOrderByCreatedAtDesc("order-1")).thenReturn(Optional.empty());
        when(refundRequestRepository.save(any(RefundRequest.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderItemRepository.findAllByOrder_Id("order-1")).thenReturn(List.of());
        when(shipmentRepository.findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
                eq("order-1"), anyCollection())).thenReturn(Optional.empty());

        RefundRequestResponse response = refundRequestService.updateStatus(
                "ref-1",
                RefundStatusUpdateRequest.builder().status(RefundStatus.REFUNDED).build()
        );

        assertEquals(RefundStatus.REFUNDED, response.getStatus());
        assertEquals(PaymentStatus.REFUNDED, order.getPaymentStatus());
        assertEquals(OrderStatus.RETURNED, order.getStatus());
        verify(loyaltyPointService).revokePointsForOrder(order, refundRequest);
    }
}
