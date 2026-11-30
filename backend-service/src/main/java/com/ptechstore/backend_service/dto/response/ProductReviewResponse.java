package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;
import java.util.Date;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductReviewResponse {
    String id;
    String productId;
    String productName;
    String productThumbnail;
    String orderItemId;
    String userId;
    String userFullName;
    String userEmail;
    String userAvatarUrl;
    Integer rating;
    String content;
    String imageUrl;
    Boolean verifiedPurchase;
    ModerationStatus status;
    String adminReply;
    String adminNote;
    String moderatedBy;
    LocalDateTime moderatedAt;
    Date createdAt;
    Date updatedAt;
}
