package com.ptechstore.backend_service.model;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Entity
@Table(name = "comments", indexes = {
        @Index(name = "idx_comments_target_status", columnList = "target_id, status"),
        @Index(name = "idx_comments_user", columnList = "user_id"),
        @Index(name = "idx_comments_parent", columnList = "parent_comment_id"),
        @Index(name = "idx_comments_status_created", columnList = "status, created_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductComment extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    User user;

    @Column(name = "target_id", nullable = false, length = 100)
    String targetId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_comment_id")
    ProductComment parentComment;

    @Column(name = "content", nullable = false, length = 1500)
    String content;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    ModerationStatus status = ModerationStatus.PENDING;

    @Column(name = "moderated_by", length = 150)
    String moderatedBy;

    @Column(name = "moderated_at")
    LocalDateTime moderatedAt;

    @Column(name = "admin_reply", length = 1500)
    String adminReply;

    @Column(name = "admin_reply_by", length = 150)
    String adminReplyBy;

    @Column(name = "admin_replied_at")
    LocalDateTime adminRepliedAt;

    @Column(name = "admin_note", length = 1000)
    String adminNote;
}
