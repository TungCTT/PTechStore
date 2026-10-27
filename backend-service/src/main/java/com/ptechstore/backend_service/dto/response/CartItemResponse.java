package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.ProductStatus;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CartItemResponse {
    String id;
    String cartId;
    String productId;
    String productName;
    ProductStatus productStatus;
    String variantId;
    String sku;
    String imageUrl;
    BigDecimal originalPrice;
    BigDecimal unitPrice;
    Integer quantity;
    Integer availableStock;
    boolean available;
    BigDecimal subtotal;
}
