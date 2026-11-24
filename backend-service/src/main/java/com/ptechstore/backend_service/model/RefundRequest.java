package com.ptechstore.backend_service.model;

import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.common.type.RefundStatus;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "refund_request")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RefundRequest extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(name = "ticket_code", nullable = false, unique = true, length = 50)
    String ticketCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_id")
    Payment payment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    User user;

    @Column(name = "refund_amount", nullable = false, precision = 15, scale = 2)
    BigDecimal refundAmount;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 30)
    PaymentMethod paymentMethod;

    @Column(name = "contact_phone", nullable = false, length = 20)
    String contactPhone;

    @Column(name = "reason", nullable = false, length = 1000)
    String reason;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    RefundStatus status = RefundStatus.PENDING;

    @Column(name = "admin_note", length = 1000)
    String adminNote;

    @Column(name = "processed_by", length = 150)
    String processedBy;

    @Column(name = "processed_at")
    LocalDateTime processedAt;
}
