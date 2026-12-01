package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.PaymentRequest;
import com.ptechstore.backend_service.dto.response.PaymentResponse;
import com.ptechstore.backend_service.dto.response.PaymentUrlResponse;
import com.ptechstore.backend_service.service.payment.IPaymentService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/payments")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentController {
    IPaymentService paymentService;

    @NonFinal
    @Value("${frontend.url:http://localhost:3000}")
    String frontendUrl;

    @GetMapping("/vn-pay")
    ApiResponse<PaymentUrlResponse> pay(HttpServletRequest request) {
        return ApiResponse.<PaymentUrlResponse>builder()
                .result(paymentService.createVnPayPayment(request))
                .build();
    }

    @PostMapping("/create")
    ApiResponse<PaymentUrlResponse> create(HttpServletRequest request, @RequestBody @Valid PaymentRequest paymentRequest) {
        return ApiResponse.<PaymentUrlResponse>builder()
                .result(paymentService.createPayUrl(request, paymentRequest))
                .build();
    }

    @GetMapping("/vn-pay-callback")
    ApiResponse<PaymentResponse> vnPayCallback(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse,
            @RequestParam Map<String, String> request) throws IOException {
        String accept = httpRequest.getHeader(HttpHeaders.ACCEPT);
        boolean wantsJson = accept != null
                && accept.contains(MediaType.APPLICATION_JSON_VALUE)
                && !accept.contains(MediaType.TEXT_HTML_VALUE);

        if (wantsJson) {
            return ApiResponse.<PaymentResponse>builder()
                    .result(paymentService.processCallback(request))
                    .build();
        }

        String baseFrontendUrl = frontendUrl.replaceAll("/+$", "");
        UriComponentsBuilder redirectBuilder = UriComponentsBuilder
                .fromUriString(baseFrontendUrl + "/thank-you")
                .queryParam("method", "VNPAY");

        try {
            PaymentResponse result = paymentService.processCallback(request);
            if (result.getOrderCode() != null) {
                redirectBuilder.queryParam("orderCode", result.getOrderCode());
            }
            if (result.getPaymentStatus() != null) {
                redirectBuilder.queryParam("paymentStatus", result.getPaymentStatus());
            }
            if (result.getTransactionCode() != null) {
                redirectBuilder.queryParam("transactionCode", result.getTransactionCode());
            }
            if (result.getAmount() != null) {
                redirectBuilder.queryParam("amount", result.getAmount());
            }
        } catch (Exception ex) {
            redirectBuilder
                    .queryParam("paymentStatus", "FAILED")
                    .queryParam("message", ex.getMessage());
        }

        httpResponse.sendRedirect(redirectBuilder.encode().build().toUriString());
        return null;
    }
}
