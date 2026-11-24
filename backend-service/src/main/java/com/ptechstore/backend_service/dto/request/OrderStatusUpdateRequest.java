package com.ptechstore.backend_service.dto.request;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.common.type.PaymentStatus;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderStatusUpdateRequest {
    @NotNull
    OrderStatus status;

    PaymentStatus paymentStatus;

    String carrier;

    String trackingCode;
}
