package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductSpecificationResponse {
    String id;
    String productId;
    String name;
    String value;
    String groupName;
}
