package com.ptechstore.backend_service.dto.request;

import com.ptechstore.backend_service.common.type.ProductStatus;
import jakarta.validation.constraints.NotBlank;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductUpdateRequest {
    @NotBlank
    String name;

    String description;

    ProductStatus status;

    @NotBlank
    String categoryId;

    @NotBlank
    String brandId;
}
