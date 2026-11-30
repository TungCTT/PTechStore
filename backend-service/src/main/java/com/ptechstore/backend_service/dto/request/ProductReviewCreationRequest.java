package com.ptechstore.backend_service.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductReviewCreationRequest {
    @NotBlank(message = "PRODUCT_NOT_EXISTED")
    String productId;

    String orderItemId;

    @NotNull(message = "INVALID_RATING")
    @Min(value = 1, message = "INVALID_RATING")
    @Max(value = 5, message = "INVALID_RATING")
    Integer rating;

    @NotBlank(message = "CONTENT_REQUIRED")
    @Size(max = 1500, message = "CONTENT_REQUIRED")
    String content;

    @Size(max = 500)
    String imageUrl;
}
