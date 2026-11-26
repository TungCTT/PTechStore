package com.ptechstore.backend_service.service.payment;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.configuration.VNPAYConfig;
import com.ptechstore.backend_service.dto.response.PaymentResponse;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.Payment;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.OrderRepository;
import com.ptechstore.backend_service.repository.PaymentRepository;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import com.ptechstore.backend_service.utility.VNPayUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.HashMap;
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
    private ILoyaltyPointService loyaltyPointService;

    @InjectMocks
    private PaymentService paymentService;

    private Payment buildPayment(OrderStatus orderStatus, PaymentStatus paymentStatus) {
        User user = new User();
        user.setId("user-1");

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
    }

    @Test
    void processCallback_whenDuplicateSuccessCallback_doesNotAwardAgain() {
        Payment payment = buildPayment(OrderStatus.CONFIRMED, PaymentStatus.PAID);
        Order order = payment.getOrder();

        when(vnPAYConfig.getSecretKey()).thenReturn("secret-key");
        when(paymentRepository.findByTransactionCode("12345678")).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        paymentService.processCallback(signedCallbackParams("12345678", "00", "secret-key"));

        verify(loyaltyPointService, never()).awardPointsForOrder(any());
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
    }
}
