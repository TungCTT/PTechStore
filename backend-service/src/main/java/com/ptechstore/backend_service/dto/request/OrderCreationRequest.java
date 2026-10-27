package com.ptechstore.backend_service.dto.request;

import com.ptechstore.backend_service.common.type.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderCreationRequest {
    String userId;

    @NotNull
    PaymentMethod paymentMethod;

    @NotBlank
    String recipientName;

    @NotBlank
    String recipientPhone;

    @NotBlank
    String shippingAddress;

    String voucherCode;

    @DecimalMin(value = "0.0")
    BigDecimal discountAmount;

    @DecimalMin(value = "0.0")
    BigDecimal shippingFee;

    String note;

    @NotEmpty(message = "ORDER_ITEMS_EMPTY")
    List<@Valid OrderItemRequest> items;
}
