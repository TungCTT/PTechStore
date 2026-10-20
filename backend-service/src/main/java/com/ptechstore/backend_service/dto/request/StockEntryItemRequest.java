package com.ptechstore.backend_service.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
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
public class StockEntryItemRequest {
    @NotBlank
    String variantId;

    @NotNull
    @Min(value = 1, message = "INVALID_STOCK_QUANTITY")
    Integer quantity;

    @NotNull
    @DecimalMin(value = "0.0")
    BigDecimal unitCost;
}
