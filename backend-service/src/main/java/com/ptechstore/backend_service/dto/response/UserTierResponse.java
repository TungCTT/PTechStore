package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UserTierResponse {
    String id;
    String userId;
    String userFullName;
    String tierId;
    String tierName;
    Integer points;
    BigDecimal discountRate;
    String nextTierName;
    Integer pointsToNextTier;
}
