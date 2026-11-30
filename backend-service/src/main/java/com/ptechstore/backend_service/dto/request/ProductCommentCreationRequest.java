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
public class ProductCommentCreationRequest {
    String targetId;

    String productId;

    String parentCommentId;

    @NotBlank(message = "CONTENT_REQUIRED")
    @Size(max = 1500, message = "CONTENT_REQUIRED")
    String content;
}
