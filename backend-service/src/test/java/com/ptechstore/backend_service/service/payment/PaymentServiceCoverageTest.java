package com.ptechstore.backend_service.service.payment;

import com.ptechstore.backend_service.common.type.*;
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
class PaymentServiceCoverageTest {

    private static final String SECRET = "test-vnpay-secret-key-123456";

    @Mock VNPAYConfig vnPAYConfig;
    @Mock OrderRepository orderRepository;
    @Mock PaymentRepository paymentRepository;
    @Mock UserRepository userRepository;
    @Mock ILoyaltyPointService loyaltyPointService;
    @Mock EmailProducer emailProducer;
    @Mock HttpServletRequest httpServletRequest;

    @InjectMocks PaymentService paymentService;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void stubVnpayConfig() {
        Map<String, String> base = new HashMap<>();
        base.put("vnp_Version", "2.1.0");
        base.put("vnp_Command", "pay");
        base.put("vnp_TmnCode", "TESTTMN");
        when(vnPAYConfig.getVNPayConfig()).thenReturn(base);
        when(vnPAYConfig.getSecretKey()).thenReturn(SECRET);
        when(vnPAYConfig.getVnp_PayUrl()).thenReturn("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html");
    }

    @Test
    void createVnPayPayment_adminDirectAndNonAdminUnauthorized() {
        when(httpServletRequest.getParameter("orderId")).thenReturn(null);

        // Non-admin rejected
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("user@ptech.vn", null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + PredefinedRole.USER_ROLE))));
        assertEquals(ErrorCode.UNAUTHORIZED,
                assertThrows(AppException.class, () -> paymentService.createVnPayPayment(httpServletRequest)).getErrorCode());

        // Admin succeeds
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("admin@ptech.vn", null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + PredefinedRole.ADMIN_ROLE))));
        when(httpServletRequest.getParameter("amount")).thenReturn("250000");
        when(httpServletRequest.getParameter("bankCode")).thenReturn("NCB");
        when(httpServletRequest.getRemoteAddr()).thenReturn("127.0.0.1");
        stubVnpayConfig();

        PaymentUrlResponse res = paymentService.createVnPayPayment(httpServletRequest);
        assertEquals("ok", res.getCode());
        assertTrue(res.getPaymentUrl().contains("vnp_BankCode=NCB"));
    }

    @Test
    void createPayUrl_validOwnerSwitchesCodToVnpayAndRejectsInvalidStates() {
        User owner = new User();
        owner.setId("u-1");
        owner.setEmail("owner@ptech.vn");

        Order order = new Order();
        order.setId("ord-1");
        order.setOrderCode("ORD-1");
        order.setUser(owner);
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.setPaymentMethod(PaymentMethod.COD);
        order.setTotalAmount(new BigDecimal("500000"));

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("owner@ptech.vn", null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + PredefinedRole.USER_ROLE))));
        when(userRepository.findByEmail("owner@ptech.vn")).thenReturn(Optional.of(owner));
        when(orderRepository.findById("ord-1")).thenReturn(Optional.of(order));
        when(httpServletRequest.getParameter("bankCode")).thenReturn("VNBANK");
        when(httpServletRequest.getRemoteAddr()).thenReturn("127.0.0.1");
        stubVnpayConfig();

        PaymentUrlResponse res = paymentService.createPayUrl(httpServletRequest,
                PaymentRequest.builder().orderId("ord-1").build());

        assertEquals("ok", res.getCode());
        assertEquals(PaymentMethod.VNPAY, order.getPaymentMethod());
        verify(paymentRepository).save(any(Payment.class));

        // Already paid order rejected
        order.setPaymentStatus(PaymentStatus.PAID);
        assertEquals(ErrorCode.INVALID_PAYMENT,
                assertThrows(AppException.class, () -> paymentService.createPayUrl(
                        httpServletRequest, PaymentRequest.builder().orderId("ord-1").build())).getErrorCode());
    }

    @Test
    void processCallback_coversInvalidSignatureAmountMismatchIdempotentAndFailedCode() {
        assertEquals(ErrorCode.INVALID_PAYMENT,
                assertThrows(AppException.class, () -> paymentService.processCallback(Map.of())).getErrorCode());

        // Invalid signature
        when(vnPAYConfig.getSecretKey()).thenReturn(SECRET);
        Map<String, String> badSig = new HashMap<>();
        badSig.put("vnp_TxnRef", "TXN-1");
        badSig.put("vnp_SecureHash", "wrong-hash");
        assertEquals(ErrorCode.INVALID_PAYMENT,
                assertThrows(AppException.class, () -> paymentService.processCallback(badSig)).getErrorCode());

        // Valid signature helper
        Order order = new Order();
        order.setId("ord-1");
        order.setOrderCode("ORD-1");
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentStatus(PaymentStatus.PENDING);

        Payment payment = new Payment();
        payment.setId("pay-1");
        payment.setOrder(order);
        payment.setAmount(new BigDecimal("100000"));
        payment.setTransactionCode("TXN-1");
        payment.setStatus(PaymentStatus.PENDING);
        when(paymentRepository.findByTransactionCode("TXN-1")).thenReturn(Optional.of(payment));

        // Failed VNPay response code (24 = customer cancelled)
        Map<String, String> failParams = new HashMap<>();
        failParams.put("vnp_TxnRef", "TXN-1");
        failParams.put("vnp_Amount", "10000000");
        failParams.put("vnp_ResponseCode", "24");
        failParams.put("vnp_SecureHash", VNPayUtil.hmacSHA512(SECRET, VNPayUtil.getPaymentURL(failParams, false)));

        PaymentResponse failedRes = paymentService.processCallback(failParams);
        assertEquals(PaymentStatus.FAILED, failedRes.getPaymentStatus());

        // Already PAID -> idempotent return
        payment.setStatus(PaymentStatus.PAID);
        PaymentResponse idempotentRes = paymentService.processCallback(failParams);
        assertEquals(PaymentStatus.PAID, idempotentRes.getPaymentStatus());

        // Amount mismatch
        payment.setStatus(PaymentStatus.PENDING);
        Map<String, String> wrongAmt = new HashMap<>();
        wrongAmt.put("vnp_TxnRef", "TXN-1");
        wrongAmt.put("vnp_Amount", "99999");
        wrongAmt.put("vnp_ResponseCode", "00");
        wrongAmt.put("vnp_SecureHash", VNPayUtil.hmacSHA512(SECRET, VNPayUtil.getPaymentURL(wrongAmt, false)));
        assertEquals(ErrorCode.INVALID_PAYMENT,
                assertThrows(AppException.class, () -> paymentService.processCallback(wrongAmt)).getErrorCode());
    }
}
