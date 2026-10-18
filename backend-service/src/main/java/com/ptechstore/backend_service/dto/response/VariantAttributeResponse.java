package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VariantAttributeResponse {
    String id;
    String productVariantId;
    String name;
    String value;
}
