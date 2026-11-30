package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.ProductStatus;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductResponse {
    String id;
    String name;
    String description;
    ProductStatus status;
    BrandResponse brand;
    CategoryResponse category;
    List<ProductVariantResponse> variants;
    List<ProductImageResponse> images;
    List<ProductSpecificationResponse> specifications;
    Double averageRating;
    Long reviewCount;
}
