package com.ptechstore.backend_service.service.payment;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.PredefinedRole;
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
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentService implements IPaymentService {

    VNPAYConfig vnPAYConfig;
    OrderRepository orderRepository;
    PaymentRepository paymentRepository;
    UserRepository userRepository;
    ILoyaltyPointService loyaltyPointService;
    EmailProducer emailProducer;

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

        if (!isCurrentUserAdmin()) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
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

        validateOrderAccess(order);

        if (order.getPaymentStatus() != PaymentStatus.PENDING || order.getStatus() != OrderStatus.PENDING) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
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
        if (response == null || response.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }

        Map<String, String> params = new HashMap<>(response);
        String vnp_SecureHash = params.remove("vnp_SecureHash");
        params.remove("vnp_SecureHashType");

        if (!StringUtils.hasText(vnp_SecureHash) || params.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }

        String hashData = VNPayUtil.getPaymentURL(params, false);
        String computedHash = VNPayUtil.hmacSHA512(vnPAYConfig.getSecretKey(), hashData);
        boolean validSignature = MessageDigest.isEqual(
                vnp_SecureHash.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8),
                computedHash.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8)
        );
        if (!validSignature) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }

        String txnRef = params.get("vnp_TxnRef");
        if (!StringUtils.hasText(txnRef)) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }

        Payment payment = paymentRepository.findByTransactionCode(txnRef)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_PAYMENT));

        String rawVnpAmount = params.get("vnp_Amount");
        if (!StringUtils.hasText(rawVnpAmount) || payment.getAmount() == null) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }

        long callbackAmount;
        try {
            callbackAmount = Long.parseLong(rawVnpAmount);
        } catch (NumberFormatException ex) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }

        long expectedAmount = payment.getAmount().multiply(BigDecimal.valueOf(100)).longValue();
        if (callbackAmount != expectedAmount) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }

        if (payment.getStatus() == PaymentStatus.PAID) {
            return toResponse(payment);
        }

        String responseCode = params.get("vnp_ResponseCode");
        if ("00".equals(responseCode)) {
            Order order = payment.getOrder();
            if (order == null || order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.RETURNED) {
                log.warn("Received late/invalid VNPay success callback for payment {} with order {} in status {}",
                        payment.getTransactionCode(),
                        order != null ? order.getOrderCode() : "null",
                        order != null ? order.getStatus() : "null");
                throw new AppException(ErrorCode.INVALID_PAYMENT);
            }

            PaymentStatus previousOrderPaymentStatus = order.getPaymentStatus();
            payment.setStatus(PaymentStatus.PAID);
            payment.setPaidAt(LocalDateTime.now());
            paymentRepository.save(payment);

            order.setPaymentStatus(PaymentStatus.PAID);
            if (order.getStatus() == OrderStatus.PENDING) {
                order.setStatus(OrderStatus.CONFIRMED);
            }
            Order savedOrder = orderRepository.save(order);
            if (previousOrderPaymentStatus != PaymentStatus.PAID) {
                loyaltyPointService.awardPointsForOrder(savedOrder);
                emailProducer.sendOrderPaidEmailEvent(savedOrder, payment.getTransactionCode());
            }
        } else {
            payment.setStatus(PaymentStatus.FAILED);
            paymentRepository.save(payment);
        }

        return toResponse(payment);
    }

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !StringUtils.hasText(auth.getName())) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private boolean isCurrentUserAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) {
            return false;
        }
        return auth.getAuthorities().stream()
                .anyMatch(a -> ("ROLE_" + PredefinedRole.ADMIN_ROLE).equals(a.getAuthority())
                        || PredefinedRole.ADMIN_ROLE.equals(a.getAuthority()));
    }

    private void validateOrderAccess(Order order) {
        if (isCurrentUserAdmin()) {
            return;
        }
        User currentUser = getCurrentUser();
        if (order.getUser() == null || !order.getUser().getId().equals(currentUser.getId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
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
