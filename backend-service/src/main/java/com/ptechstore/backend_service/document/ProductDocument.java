package com.ptechstore.backend_service.document;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductDocument {
    String id;
    String name;
    String description;
    String categoryId;
    String categoryName;
    String categorySlug;
    String brandId;
    String brandName;
    String brandSlug;
    BigDecimal minPrice;
    BigDecimal maxPrice;
    String thumbnailUrl;
    String searchText;
}
