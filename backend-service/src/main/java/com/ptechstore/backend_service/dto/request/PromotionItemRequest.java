package com.ptechstore.backend_service.dto.request;

import com.ptechstore.backend_service.common.type.DiscountType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PromotionItemRequest {
    @NotBlank
    String variantId;

    @NotNull
    DiscountType type;

    @NotNull
    @DecimalMin(value = "0.0", inclusive = false, message = "INVALID_DISCOUNT_VALUE")
    BigDecimal value;
}
