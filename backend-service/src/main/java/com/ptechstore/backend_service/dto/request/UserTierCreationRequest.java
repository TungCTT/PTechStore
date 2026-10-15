package com.ptechstore.backend_service.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UserTierCreationRequest {
    @NotBlank
    String userId;

    @NotBlank
    String tierId;

    @Min(value = 0, message = "INVALID_POINTS")
    @Builder.Default
    Integer points = 0;
}
