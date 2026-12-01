package com.ptechstore.backend_service.dto.request;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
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
    @JsonProperty("default")
    @JsonAlias("isDefault")
    Boolean isDefault;
}
