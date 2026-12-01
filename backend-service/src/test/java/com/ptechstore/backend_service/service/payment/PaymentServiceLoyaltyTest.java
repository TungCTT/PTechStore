package com.ptechstore.backend_service.service.payment;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.configuration.VNPAYConfig;
import com.ptechstore.backend_service.dto.request.PaymentRequest;
import com.ptechstore.backend_service.dto.response.PaymentResponse;
import com.ptechstore.backend_service.dto.response.PaymentUrlResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.Payment;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.producer.EmailProducer;
import com.ptechstore.backend_service.repository.OrderRepository;
import com.ptechstore.backend_service.repository.PaymentRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import com.ptechstore.backend_service.utility.VNPayUtil;
import jakarta.servlet.http.HttpServletRequest;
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
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceLoyaltyTest {

    @Mock
    private VNPAYConfig vnPAYConfig;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ILoyaltyPointService loyaltyPointService;
    @Mock
    private EmailProducer emailProducer;

    @InjectMocks
    private PaymentService paymentService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private Payment buildPayment(OrderStatus orderStatus, PaymentStatus paymentStatus) {
        User user = new User();
        user.setId("user-1");
        user.setEmail("owner@ptechstore.com");

        Order order = new Order();
        order.setId("order-1");
        order.setOrderCode("ORD-20261126-000001");
        order.setUser(user);
        order.setStatus(orderStatus);
        order.setPaymentMethod(PaymentMethod.VNPAY);
        order.setPaymentStatus(paymentStatus);
        order.setTotalAmount(new BigDecimal("25000000"));

        Payment payment = new Payment();
        payment.setId("pay-1");
        payment.setOrder(order);
        payment.setMethod(PaymentMethod.VNPAY);
        payment.setAmount(order.getTotalAmount());
        payment.setStatus(paymentStatus);
        payment.setTransactionCode("12345678");
        return payment;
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

    private Map<String, String> signedCallbackParams(String txnRef, String responseCode, String secret) {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_TxnRef", txnRef);
        params.put("vnp_ResponseCode", responseCode);
        params.put("vnp_Amount", "2500000000");
        String hashData = VNPayUtil.getPaymentURL(params, false);
        params.put("vnp_SecureHash", VNPayUtil.hmacSHA512(secret, hashData));
        return params;
    }

    @Test
    void processCallback_whenSuccessAndUnpaid_awardsPointsOnce() {
        Payment payment = buildPayment(OrderStatus.PENDING, PaymentStatus.PENDING);
        Order order = payment.getOrder();

        when(vnPAYConfig.getSecretKey()).thenReturn("secret-key");
        when(paymentRepository.findByTransactionCode("12345678")).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentResponse response = paymentService.processCallback(
                signedCallbackParams("12345678", "00", "secret-key")
        );

        assertEquals(PaymentStatus.PAID, response.getPaymentStatus());
        assertEquals(PaymentStatus.PAID, order.getPaymentStatus());
        assertEquals(OrderStatus.CONFIRMED, order.getStatus());
        verify(loyaltyPointService).awardPointsForOrder(order);
        verify(emailProducer).sendOrderPaidEmailEvent(order, "12345678");
    }

    @Test
    void processCallback_whenDuplicateSuccessCallback_doesNotAwardAgain() {
        Payment payment = buildPayment(OrderStatus.CONFIRMED, PaymentStatus.PAID);

        when(vnPAYConfig.getSecretKey()).thenReturn("secret-key");
        when(paymentRepository.findByTransactionCode("12345678")).thenReturn(Optional.of(payment));

        PaymentResponse response = paymentService.processCallback(
                signedCallbackParams("12345678", "00", "secret-key")
        );

        assertEquals(PaymentStatus.PAID, response.getPaymentStatus());
        verify(paymentRepository, never()).save(any());
        verify(orderRepository, never()).save(any());
        verify(loyaltyPointService, never()).awardPointsForOrder(any());
        verify(emailProducer, never()).sendOrderPaidEmailEvent(any(), any());
    }

    @Test
    void processCallback_whenFailed_doesNotAwardPoints() {
        Payment payment = buildPayment(OrderStatus.PENDING, PaymentStatus.PENDING);

        when(vnPAYConfig.getSecretKey()).thenReturn("secret-key");
        when(paymentRepository.findByTransactionCode("12345678")).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentResponse response = paymentService.processCallback(
                signedCallbackParams("12345678", "24", "secret-key")
        );

        assertEquals(PaymentStatus.FAILED, response.getPaymentStatus());
        verify(loyaltyPointService, never()).awardPointsForOrder(any());
        verify(emailProducer, never()).sendOrderPaidEmailEvent(any(), any());
    }

    @Test
    void processCallback_whenMissingSecureHash_throwsInvalidPayment() {
        Map<String, String> params = new HashMap<>();
        params.put("vnp_TxnRef", "12345678");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_Amount", "2500000000");

        AppException ex = assertThrows(AppException.class, () -> paymentService.processCallback(params));
        assertEquals(ErrorCode.INVALID_PAYMENT, ex.getErrorCode());
        verifyNoInteractions(paymentRepository, orderRepository, loyaltyPointService);
    }

    @Test
    void processCallback_whenInvalidSecureHash_throwsInvalidPayment() {
        Map<String, String> params = signedCallbackParams("12345678", "00", "wrong-secret");
        when(vnPAYConfig.getSecretKey()).thenReturn("secret-key");

        AppException ex = assertThrows(AppException.class, () -> paymentService.processCallback(params));
        assertEquals(ErrorCode.INVALID_PAYMENT, ex.getErrorCode());
        verifyNoInteractions(paymentRepository, orderRepository, loyaltyPointService);
    }

    @Test
    void processCallback_whenPaymentNotFound_throwsInvalidPayment() {
        when(vnPAYConfig.getSecretKey()).thenReturn("secret-key");
        when(paymentRepository.findByTransactionCode("99999999")).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () ->
                paymentService.processCallback(signedCallbackParams("99999999", "00", "secret-key")));
        assertEquals(ErrorCode.INVALID_PAYMENT, ex.getErrorCode());
        verify(loyaltyPointService, never()).awardPointsForOrder(any());
    }

    @Test
    void processCallback_whenAmountMismatch_throwsInvalidPayment() {
        Payment payment = buildPayment(OrderStatus.PENDING, PaymentStatus.PENDING);
        Map<String, String> params = new HashMap<>();
        params.put("vnp_TxnRef", "12345678");
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_Amount", "100000");
        params.put("vnp_SecureHash", VNPayUtil.hmacSHA512("secret-key", VNPayUtil.getPaymentURL(params, false)));

        when(vnPAYConfig.getSecretKey()).thenReturn("secret-key");
        when(paymentRepository.findByTransactionCode("12345678")).thenReturn(Optional.of(payment));

        AppException ex = assertThrows(AppException.class, () -> paymentService.processCallback(params));
        assertEquals(ErrorCode.INVALID_PAYMENT, ex.getErrorCode());
        verify(paymentRepository, never()).save(any());
        verify(orderRepository, never()).save(any());
        verify(loyaltyPointService, never()).awardPointsForOrder(any());
        verify(emailProducer, never()).sendOrderPaidEmailEvent(any(), any());
    }

    @Test
    void processCallback_whenOrderCancelled_throwsInvalidPaymentAndDoesNotAwardPoints() {
        Payment payment = buildPayment(OrderStatus.CANCELLED, PaymentStatus.FAILED);
        payment.setStatus(PaymentStatus.PENDING);

        when(vnPAYConfig.getSecretKey()).thenReturn("secret-key");
        when(paymentRepository.findByTransactionCode("12345678")).thenReturn(Optional.of(payment));

        AppException ex = assertThrows(AppException.class, () ->
                paymentService.processCallback(signedCallbackParams("12345678", "00", "secret-key")));
        assertEquals(ErrorCode.INVALID_PAYMENT, ex.getErrorCode());
        verify(paymentRepository, never()).save(any());
        verify(orderRepository, never()).save(any());
        verify(loyaltyPointService, never()).awardPointsForOrder(any());
        verify(emailProducer, never()).sendOrderPaidEmailEvent(any(), any());
    }

    @Test
    void createPayUrl_whenCalledByDifferentNonAdminUser_throwsUnauthorized() {
        Payment payment = buildPayment(OrderStatus.PENDING, PaymentStatus.PENDING);
        Order order = payment.getOrder();

        User attacker = new User();
        attacker.setId("user-attacker");
        attacker.setEmail("attacker@ptechstore.com");

        authenticateAs(attacker.getEmail(), "ROLE_USER");
        when(orderRepository.findById(order.getId())).thenReturn(Optional.of(order));
        when(userRepository.findByEmail(attacker.getEmail())).thenReturn(Optional.of(attacker));

        HttpServletRequest request = mock(HttpServletRequest.class);
        PaymentRequest paymentRequest = PaymentRequest.builder()
                .orderId(order.getId())
                .userId(order.getUser().getId())
                .build();

        AppException ex = assertThrows(AppException.class, () -> paymentService.createPayUrl(request, paymentRequest));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
        verify(paymentRepository, never()).save(any());
    }

    @Test
    void createPayUrl_whenCalledByOrderOwner_succeedsAndSavesPendingPayment() {
        Payment existing = buildPayment(OrderStatus.PENDING, PaymentStatus.PENDING);
        Order order = existing.getOrder();
        User owner = order.getUser();

        authenticateAs(owner.getEmail(), "ROLE_USER");
        when(orderRepository.findById(order.getId())).thenReturn(Optional.of(order));
        when(userRepository.findByEmail(owner.getEmail())).thenReturn(Optional.of(owner));
        when(vnPAYConfig.getVNPayConfig()).thenReturn(new HashMap<>());
        when(vnPAYConfig.getSecretKey()).thenReturn("secret-key");
        when(vnPAYConfig.getVnp_PayUrl()).thenReturn("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html");
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));

        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getHeader("X-FORWARDED-FOR")).thenReturn("127.0.0.1");
        when(request.getParameter("bankCode")).thenReturn(null);

        PaymentUrlResponse response = paymentService.createPayUrl(
                request,
                PaymentRequest.builder().orderId(order.getId()).build()
        );

        assertEquals("ok", response.getCode());
        assertNotNull(response.getPaymentUrl());
        verify(paymentRepository).save(argThat(p ->
                p.getStatus() == PaymentStatus.PENDING
                        && p.getOrder().equals(order)
                        && p.getAmount().compareTo(order.getTotalAmount()) == 0
        ));
    }

    @Test
    void createVnPayPayment_withoutOrderIdAsNonAdmin_throwsUnauthorized() {
        authenticateAs("user@ptechstore.com", "ROLE_USER");
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getParameter("orderId")).thenReturn(null);

        AppException ex = assertThrows(AppException.class, () -> paymentService.createVnPayPayment(request));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }
}
