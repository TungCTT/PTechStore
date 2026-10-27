package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.DiscountType;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PromotionItemResponse {
    String id;
    String promotionId;
    String variantId;
    String sku;
    String productName;
    BigDecimal originalPrice;
    DiscountType type;
    BigDecimal value;
    BigDecimal discountedPrice;
}
