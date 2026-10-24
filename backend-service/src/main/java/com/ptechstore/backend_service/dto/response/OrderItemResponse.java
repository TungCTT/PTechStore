package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class OrderItemResponse {
    String id;
    String orderId;
    String variantId;
    String sku;
    String itemName;
    String imageUrl;
    BigDecimal unitPrice;
    Integer quantity;
    BigDecimal subtotal;
}
