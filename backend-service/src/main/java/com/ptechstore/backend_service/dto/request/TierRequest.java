package com.ptechstore.backend_service.dto.request;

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
public class TierRequest {
    @NotBlank
    String tierName;

    @Min(value = 0)
    Integer minPoints;

    @NotNull()
    BigDecimal discountRate;

    String description;
}
