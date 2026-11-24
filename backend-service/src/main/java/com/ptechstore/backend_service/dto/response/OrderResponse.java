package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.ShipmentStatus;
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
public class OrderResponse {
    String id;
    String orderCode;
    String userId;
    String userFullName;
    OrderStatus status;
    PaymentMethod paymentMethod;
    PaymentStatus paymentStatus;
    ShipmentStatus shipmentStatus;
    String carrier;
    String trackingCode;
    LocalDateTime shippedAt;
    LocalDateTime deliveredAt;
    String voucherCode;
    BigDecimal discountAmount;
    BigDecimal shippingFee;
    BigDecimal totalAmount;
    String recipientName;
    String recipientPhone;
    String shippingAddress;
    String note;
    Date createdAt;
    Date updatedAt;
    List<OrderItemResponse> items;
}
