package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.PaymentRequest;
import com.ptechstore.backend_service.dto.response.PaymentUrlResponse;
import com.ptechstore.backend_service.service.payment.IPaymentService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentController {
    IPaymentService paymentService;

    @PostMapping
    ApiResponse<PaymentUrlResponse> create(HttpServletRequest request, @RequestBody PaymentRequest paymentRequest) {
        return ApiResponse.<PaymentUrlResponse>builder()
                .result(paymentService.createPayUrl(request, paymentRequest)).build();
    }
}
