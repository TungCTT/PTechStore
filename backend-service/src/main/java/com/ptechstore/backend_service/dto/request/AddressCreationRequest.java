package com.ptechstore.backend_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AddressCreationRequest {
    @NotBlank
    String userId;

    @NotBlank
    String recipientName;

    @NotBlank(message = "PHONE_INVALID")
    String phone;

    @NotBlank
    String province;

    @NotBlank
    String district;

    @NotBlank
    String ward;

    @NotBlank
    String detailAddress;

    boolean isDefault;
}
