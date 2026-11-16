package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.PaymentRequest;
import com.ptechstore.backend_service.dto.response.PaymentResponse;
import com.ptechstore.backend_service.dto.response.PaymentUrlResponse;
import com.ptechstore.backend_service.service.payment.IPaymentService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentController {
    IPaymentService paymentService;

    @GetMapping("/vn-pay")
    ApiResponse<PaymentUrlResponse> pay(HttpServletRequest request) {
        return ApiResponse.<PaymentUrlResponse>builder()
                .result(paymentService.createVnPayPayment(request))
                .build();
    }

    @PostMapping("/create")
    ApiResponse<PaymentUrlResponse> create(HttpServletRequest request, @RequestBody PaymentRequest paymentRequest) {
        return ApiResponse.<PaymentUrlResponse>builder()
                .result(paymentService.createPayUrl(request, paymentRequest))
                .build();
    }

    @GetMapping("/vn-pay-callback")
    ApiResponse<PaymentResponse> vnPayCallback(@RequestParam Map<String, String> request) {
        return ApiResponse.<PaymentResponse>builder()
                .result(paymentService.processCallback(request))
                .build();
    }
}

