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
public class ProductCommentResponse {
    String id;
    String targetId;
    String parentCommentId;
    String productId;
    String productName;
    String productThumbnail;
    String userId;
    String userFullName;
    String userEmail;
    String userAvatarUrl;
    String content;
    ModerationStatus status;
    String adminReply;
    String adminReplyBy;
    LocalDateTime adminRepliedAt;
    String adminNote;
    String moderatedBy;
    LocalDateTime moderatedAt;
    Date createdAt;
    Date updatedAt;
}
