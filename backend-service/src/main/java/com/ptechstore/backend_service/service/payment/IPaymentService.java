package com.ptechstore.backend_service.service.payment;

import com.ptechstore.backend_service.dto.request.PaymentRequest;
import com.ptechstore.backend_service.dto.response.PaymentResponse;
import com.ptechstore.backend_service.dto.response.PaymentUrlResponse;
import jakarta.servlet.http.HttpServletRequest;

import java.util.Map;

public interface IPaymentService {
    PaymentUrlResponse createVnPayPayment(HttpServletRequest request);

    PaymentUrlResponse createPayUrl(HttpServletRequest request, PaymentRequest paymentRequest);

    PaymentResponse processCallback(Map<String, String> request);
}
