package com.ptechstore.backend_service.service.payment;

import com.ptechstore.backend_service.dto.request.PaymentRequest;
import com.ptechstore.backend_service.dto.response.PaymentResponse;

public interface IPaymentService {
    PaymentResponse create(PaymentRequest request);

}
