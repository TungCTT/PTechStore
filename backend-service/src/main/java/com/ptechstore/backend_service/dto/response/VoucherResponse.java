package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.DiscountType;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VoucherResponse {
    String id;
    String code;
    DiscountType type;
    BigDecimal value;
    BigDecimal minOrderValue;
    BigDecimal maxDiscount;
    Integer usageLimit;
    long usedCount;
    LocalDate startDate;
    LocalDate endDate;
    Boolean isActive;
    boolean valid;
}
