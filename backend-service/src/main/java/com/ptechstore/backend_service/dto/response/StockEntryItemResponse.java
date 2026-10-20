package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class StockEntryItemResponse {
    String id;
    String stockEntryId;
    String variantId;
    String sku;
    String productName;
    Integer quantity;
    BigDecimal unitCost;
    BigDecimal subtotal;
}
