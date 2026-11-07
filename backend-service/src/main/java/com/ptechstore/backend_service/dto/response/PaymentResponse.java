package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.PaymentStatus;
import jakarta.persistence.Enumerated;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Builder
public class PaymentResponse {
    String orderId;
    String paymentId;
    String orderCode;
    PaymentStatus paymentStatus;
    String transactionCode;
    BigDecimal amount;
    LocalDateTime paidAt;
}
