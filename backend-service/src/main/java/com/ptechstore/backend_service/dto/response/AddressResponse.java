package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AddressResponse {
    String id;
    String userId;
    String recipientName;
    String phone;
    String province;
    String district;
    String ward;
    String detailAddress;
    boolean isDefault;
}
