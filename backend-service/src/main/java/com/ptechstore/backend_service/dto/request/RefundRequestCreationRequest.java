package com.ptechstore.backend_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RefundRequestCreationRequest {
    @NotBlank(message = "ORDER_NOT_EXISTED")
    String orderCode;

    @NotBlank(message = "REFUND_REASON_REQUIRED")
    @Size(max = 1000)
    String reason;

    @NotBlank(message = "PHONE_INVALID")
    @Size(max = 20, message = "PHONE_INVALID")
    String contactPhone;
}
