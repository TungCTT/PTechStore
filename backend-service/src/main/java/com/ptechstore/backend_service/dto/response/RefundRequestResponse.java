package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.RefundStatus;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Date;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RefundRequestResponse {
    String id;
    String ticketCode;

    String orderId;
    String orderCode;
    OrderStatus orderStatus;
    PaymentStatus orderPaymentStatus;

    String paymentId;
    String transactionCode;

    String userId;
    String userFullName;
    String userEmail;

    BigDecimal refundAmount;
    PaymentMethod paymentMethod;
    String contactPhone;
    String reason;

    RefundStatus status;
    String adminNote;
    String processedBy;
    LocalDateTime processedAt;

    LocalDateTime deliveredAt;
    List<OrderItemResponse> orderItems;

    Date createdAt;
    Date updatedAt;
}
