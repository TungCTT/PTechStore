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
import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import com.ptechstore.backend_service.utility.VNPayUtil;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentService implements IPaymentService {

    VNPAYConfig vnPAYConfig;
    OrderRepository orderRepository;
    PaymentRepository paymentRepository;

    @Transactional
    @Override
    public PaymentUrlResponse createPayUrl(HttpServletRequest request, PaymentRequest paymentRequest){
    Order order = orderRepository.findById(paymentRequest.getOrderId()).orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_EXISTED));
    if(order.getPaymentStatus()!= PaymentStatus.PENDING||order.getStatus()!= OrderStatus.PENDING) {
        throw new AppException(ErrorCode.INVALID_PAYMENT);
    }
    if(order.getPaymentMethod()!= PaymentMethod.VNPAY) {
        throw new AppException(ErrorCode.INVALID_PAYMENT);
    }
    if(!order.getUser().getId().equals(paymentRequest.getUserId())){
        throw new AppException(ErrorCode.UNAUTHORIZED);
    }
    Map<String, String> vnpParams = vnPAYConfig.getVNPayConfig();
    vnpParams.put("vnp_Amount", String.valueOf(order.getTotalAmount().multiply(BigDecimal.valueOf(100)).longValue()));
    vnpParams.put("vnp_IpAddr", String.valueOf(VNPayUtil.getIpAddress(request)));
    String txnRef = order.getOrderCode() + "-" + VNPayUtil.getRandomNumber(4);
    vnpParams.put("vnp_TxnRef", txnRef);
    vnpParams.put("vnp_OrderInfo", "Thanh toan don hang"+ order.getOrderCode());
    String hashData = VNPayUtil.getPaymentURL(vnpParams, false);
    String queryUrl = VNPayUtil.getPaymentURL(vnpParams, true);
    String vnp_SecureHash = VNPayUtil.hmacSHA512(vnPAYConfig.getSecretKey(), hashData);
    PaymentUrlResponse paymentUrlResponse = new PaymentUrlResponse();
    String paymentUrl = vnPAYConfig.getVnp_PayUrl() + "?" + queryUrl + "&vnp_SecureHash=" + vnp_SecureHash;
    Payment payment = new Payment();
    payment.setAmount(new BigDecimal(order.getTotalAmount().longValue()));
    payment.setMethod(PaymentMethod.VNPAY);
    payment.setOrder(order);
    payment.setStatus(PaymentStatus.PENDING);
    payment.setTransactionCode(txnRef);
    paymentRepository.save(payment);
    return PaymentUrlResponse.builder().paymentUrl(paymentUrl).build();
    }

    @Transactional
    @Override
    public PaymentResponse processCallback(Map<String, String> response){
        String vnp_SecureHash = response.remove("vnp_SecureHash");
        response.remove("vnp_SecureHashType");
        String hashData = VNPayUtil.getPaymentURL(response, false);
        if(vnp_SecureHash==null||!vnp_SecureHash.equalsIgnoreCase(VNPayUtil.hmacSHA512(vnPAYConfig.getSecretKey(), hashData))){
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }
        Payment payment = paymentRepository.findByTransactionCode(response.get("vnp_TxnRef")).orElseThrow(() -> new AppException(ErrorCode.INVALID_PAYMENT));
        Order order = payment.getOrder();
        if(order.getPaymentStatus()!= PaymentStatus.PENDING||order.getStatus()!= OrderStatus.PENDING) {
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }
        if(order.getTotalAmount().multiply(BigDecimal.valueOf(100)).compareTo(BigDecimal.valueOf(Long.parseLong(response.get("vnp_Amount"))))!=0){
            throw new AppException(ErrorCode.INVALID_PAYMENT);
        }
        if("00".equals(response.get("vnp_ResponseCode"))){
            payment.setStatus(PaymentStatus.PAID);
            payment.setPaidAt(LocalDateTime.now());
            paymentRepository.save(payment);
            order.setPaymentStatus(PaymentStatus.PAID);
            order.setStatus(OrderStatus.CONFIRMED);
            orderRepository.save(order);
        }
        else{
            payment.setStatus(PaymentStatus.FAILED);
            paymentRepository.save(payment);
        }
        return toResponse(payment);
    }

    PaymentResponse toResponse(Payment payment){
        return PaymentResponse.builder()
                .orderId(payment.getOrder().getId())
                .amount(payment.getAmount())
                .paymentId(payment.getId())
                .orderCode(payment.getOrder().getOrderCode())
                .paidAt(payment.getPaidAt())
                .paymentStatus(payment.getStatus())
                .transactionCode(payment.getTransactionCode())
                .build();
    }
}
