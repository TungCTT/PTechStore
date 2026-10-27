package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductVariantResponse {
    String id;
    String productId;
    String sku;
    BigDecimal price;
    BigDecimal discountedPrice;
    Integer stock;
    String imageUrl;
    List<VariantAttributeResponse> attributes;
}
