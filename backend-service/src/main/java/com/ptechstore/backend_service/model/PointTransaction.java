package com.ptechstore.backend_service.model;

import com.ptechstore.backend_service.common.type.PointTransactionType;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Table(
        name = "point_transaction",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_point_tx_order_type",
                columnNames = {"order_id", "type"}
        )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PointTransaction extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "refund_request_id")
    RefundRequest refundRequest;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 30)
    PointTransactionType type;

    @Column(name = "points_delta", nullable = false)
    Integer pointsDelta;

    @Column(name = "balance_before", nullable = false)
    Integer balanceBefore;

    @Column(name = "balance_after", nullable = false)
    Integer balanceAfter;

    @Column(name = "tier_before", length = 50)
    String tierBefore;

    @Column(name = "tier_after", length = 50)
    String tierAfter;

    @Column(name = "note", length = 500)
    String note;
}
