package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductReviewSummaryResponse {
    double averageRating;
    long totalReviews;
    Map<Integer, Long> ratingCounts;
    List<ProductReviewResponse> reviews;
}
