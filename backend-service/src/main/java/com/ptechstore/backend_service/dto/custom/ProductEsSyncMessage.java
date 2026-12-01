package com.ptechstore.backend_service.dto.custom;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.Date;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductEsSyncMessage {
    String messageId;
    String action;
    String productId;
    Date createdAt;
}
