package com.ptechstore.backend_service.model;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Entity
@Table(name = "reviews", indexes = {
        @Index(name = "idx_reviews_product_status", columnList = "product_id, status"),
        @Index(name = "idx_reviews_user", columnList = "user_id"),
        @Index(name = "idx_reviews_status_created", columnList = "status, created_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ProductReview extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    Product product;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_item_id")
    OrderItem orderItem;

    @Column(name = "rating", nullable = false)
    Integer rating;

    @Column(name = "content", nullable = false, length = 1500)
    String content;

    @Column(name = "image_url", length = 500)
    String imageUrl;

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

    @Column(name = "admin_note", length = 1000)
    String adminNote;
}
