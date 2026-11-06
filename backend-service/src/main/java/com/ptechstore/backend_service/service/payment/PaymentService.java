package com.ptechstore.backend_service.service.payment;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.configuration.VNPAYConfig;
import com.ptechstore.backend_service.dto.request.PaymentRequest;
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
    if(!order.getUser().getId().equals(paymentRequest.getOrderId())){
        throw new AppException(ErrorCode.UNAUTHORIZED);
    }
    Map<String, String> vnpParams = vnPAYConfig.getVNPayConfig();
    vnpParams.put("vnp_Amount", String.valueOf(order.getTotalAmount().multiply(BigDecimal.valueOf(100)).longValue()));
    vnpParams.put("vnp_IpAddr", String.valueOf(VNPayUtil.getIpAddress(request)));
    String txnRef = order.getOrderCode() + "-" + VNPayUtil.getRandomNumber(4);
    vnpParams.put("vnp_txnRef", txnRef);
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

}
