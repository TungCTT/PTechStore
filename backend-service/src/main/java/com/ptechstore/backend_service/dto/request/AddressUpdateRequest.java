package com.ptechstore.backend_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AddressUpdateRequest {
    String recipientName;
    String phone;
    String province;
    String district;
    String ward;
    String detailAddress;
    boolean isDefault;
}
