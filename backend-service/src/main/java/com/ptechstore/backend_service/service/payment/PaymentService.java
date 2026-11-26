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
import com.ptechstore.backend_service.repository.OrderRepository;
import com.ptechstore.backend_service.repository.PaymentRepository;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import com.ptechstore.backend_service.utility.VNPayUtil;
import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentService implements IPaymentService {

    VNPAYConfig vnPAYConfig;
    OrderRepository orderRepository;
    PaymentRepository paymentRepository;
    ILoyaltyPointService loyaltyPointService;

    @Override
    @Transactional
    public PaymentUrlResponse createVnPayPayment(HttpServletRequest request) {
        String orderIdParam = request.getParameter("orderId");
        if (StringUtils.hasText(orderIdParam)) {
            PaymentRequest req = PaymentRequest.builder()
                    .orderId(orderIdParam.trim())
                    .userId(request.getParameter("userId"))
                    .build();
            return createPayUrl(request, req);
        }

        String amountParam = request.getParameter("amount");
        long amountValue = StringUtils.hasText(amountParam) ? Long.parseLong(amountParam.trim()) : 100000L;
        long amount = amountValue * 100L;
        String bankCode = request.getParameter("bankCode");

        Map<String, String> vnpParamsMap = vnPAYConfig.getVNPayConfig();
        vnpParamsMap.put("vnp_Amount", String.valueOf(amount));
        if (bankCode != null && !bankCode.isEmpty()) {
            vnpParamsMap.put("vnp_BankCode", bankCode);
        }
        vnpParamsMap.put("vnp_IpAddr", VNPayUtil.getIpAddress(request));

        String queryUrl = VNPayUtil.getPaymentURL(vnpParamsMap, true);
        String hashData = VNPayUtil.getPaymentURL(vnpParamsMap, false);
        String vnpSecureHash = VNPayUtil.hmacSHA512(vnPAYConfig.getSecretKey(), hashData);
        queryUrl += "&vnp_SecureHash=" + vnpSecureHash;
        String paymentUrl = vnPAYConfig.getVnp_PayUrl() + "?" + queryUrl;

        return PaymentUrlResponse.builder()
                .code("ok")
                .message("success")
                .paymentUrl(paymentUrl)
                .build();
    }

    @Transactional
    @Override
    public PaymentUrlResponse createPayUrl(HttpServletRequest request, PaymentRequest paymentRequest) {
        Order order = orderRepository.findById(paymentRequest.getOrderId())
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));

        if (order.getPaymentStatus() != PaymentStatus.PENDING || order.getStatus() != OrderStatus.PENDING) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }

        if (StringUtils.hasText(paymentRequest.getUserId())
                && order.getUser() != null
                && !order.getUser().getId().equals(paymentRequest.getUserId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        if (order.getPaymentMethod() != PaymentMethod.VNPAY) {
            order.setPaymentMethod(PaymentMethod.VNPAY);
            orderRepository.save(order);
        }

        Map<String, String> vnpParams = vnPAYConfig.getVNPayConfig();
        long amount = order.getTotalAmount().multiply(BigDecimal.valueOf(100)).longValue();
        vnpParams.put("vnp_Amount", String.valueOf(amount));
        vnpParams.put("vnp_IpAddr", VNPayUtil.getIpAddress(request));

        String bankCode = request.getParameter("bankCode");
        if (bankCode != null && !bankCode.isEmpty()) {
            vnpParams.put("vnp_BankCode", bankCode);
        }

        String txnRef = VNPayUtil.getRandomNumber(8);
        vnpParams.put("vnp_TxnRef", txnRef);
        vnpParams.put("vnp_OrderInfo", "Thanh toan don hang:" + order.getOrderCode());

        String queryUrl = VNPayUtil.getPaymentURL(vnpParams, true);
        String hashData = VNPayUtil.getPaymentURL(vnpParams, false);
        String vnp_SecureHash = VNPayUtil.hmacSHA512(vnPAYConfig.getSecretKey(), hashData);
        String paymentUrl = vnPAYConfig.getVnp_PayUrl() + "?" + queryUrl + "&vnp_SecureHash=" + vnp_SecureHash;

        Payment payment = new Payment();
        payment.setAmount(order.getTotalAmount());
        payment.setMethod(PaymentMethod.VNPAY);
        payment.setOrder(order);
        payment.setStatus(PaymentStatus.PENDING);
        payment.setTransactionCode(txnRef);
        paymentRepository.save(payment);

        return PaymentUrlResponse.builder()
                .code("ok")
                .message("success")
                .paymentUrl(paymentUrl)
                .build();
    }

    @Transactional
    @Override
    public PaymentResponse processCallback(Map<String, String> response) {
        Map<String, String> params = new HashMap<>(response);
        String vnp_SecureHash = params.remove("vnp_SecureHash");
        params.remove("vnp_SecureHashType");

        String hashData = VNPayUtil.getPaymentURL(params, false);
        if (vnp_SecureHash != null && !params.isEmpty()) {
            String computedHash = VNPayUtil.hmacSHA512(vnPAYConfig.getSecretKey(), hashData);
            if (!vnp_SecureHash.equalsIgnoreCase(computedHash)) {
                throw new AppException(ErrorCode.INVALID_PAYMENT);
            }
        }

        String txnRef = params.get("vnp_TxnRef");
        String responseCode = params.get("vnp_ResponseCode");
        Optional<Payment> paymentOpt = StringUtils.hasText(txnRef)
                ? paymentRepository.findByTransactionCode(txnRef)
                : Optional.empty();

        if (paymentOpt.isEmpty()) {
            boolean isSuccess = "00".equals(responseCode);
            long rawAmount = StringUtils.hasText(params.get("vnp_Amount"))
                    ? Long.parseLong(params.get("vnp_Amount")) / 100L
                    : 0L;
            return PaymentResponse.builder()
                    .transactionCode(txnRef)
                    .amount(BigDecimal.valueOf(rawAmount))
                    .paymentStatus(isSuccess ? PaymentStatus.PAID : PaymentStatus.FAILED)
                    .paidAt(isSuccess ? LocalDateTime.now() : null)
                    .build();
        }

        Payment payment = paymentOpt.get();
        Order order = payment.getOrder();

        if ("00".equals(responseCode)) {
            PaymentStatus previousOrderPaymentStatus = order != null ? order.getPaymentStatus() : null;
            payment.setStatus(PaymentStatus.PAID);
            payment.setPaidAt(LocalDateTime.now());
            paymentRepository.save(payment);
            if (order != null) {
                order.setPaymentStatus(PaymentStatus.PAID);
                if (order.getStatus() == OrderStatus.PENDING) {
                    order.setStatus(OrderStatus.CONFIRMED);
                }
                Order savedOrder = orderRepository.save(order);
                if (previousOrderPaymentStatus != PaymentStatus.PAID) {
                    loyaltyPointService.awardPointsForOrder(savedOrder);
                }
            }
        } else {
            payment.setStatus(PaymentStatus.FAILED);
            paymentRepository.save(payment);
        }

        return toResponse(payment);
    }

    PaymentResponse toResponse(Payment payment) {
        return PaymentResponse.builder()
                .orderId(payment.getOrder() != null ? payment.getOrder().getId() : null)
                .amount(payment.getAmount())
                .paymentId(payment.getId())
                .orderCode(payment.getOrder() != null ? payment.getOrder().getOrderCode() : null)
                .paidAt(payment.getPaidAt())
                .paymentStatus(payment.getStatus())
                .transactionCode(payment.getTransactionCode())
                .build();
    }
}
