package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VoucherApplyResponse {
    String voucherId;
    String code;
    BigDecimal itemsSubtotal;
    BigDecimal discountAmount;
    BigDecimal finalSubtotal;
}
