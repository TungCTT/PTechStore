package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.RefundStatus;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RefundEligibilityResponse {
    boolean eligible;
    String ineligibleCode;
    String message;

    String orderId;
    String orderCode;
    OrderStatus orderStatus;
    PaymentStatus paymentStatus;
    PaymentMethod paymentMethod;
    BigDecimal totalAmount;

    LocalDateTime deliveredAt;
    LocalDateTime refundDeadline;
    Long daysRemaining;
    Integer refundWindowDays;

    String suggestedPhone;
    String phoneSource;

    String existingTicketCode;
    RefundStatus existingTicketStatus;

    List<String> itemsSummary;
}
