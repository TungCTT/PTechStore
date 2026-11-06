package com.ptechstore.backend_service.service.payment;

import com.ptechstore.backend_service.dto.request.PaymentRequest;
import com.ptechstore.backend_service.dto.response.PaymentUrlResponse;
import jakarta.servlet.http.HttpServletRequest;

public interface IPaymentService {
    PaymentUrlResponse createPayUrl(HttpServletRequest request, PaymentRequest paymentRequest);

}
