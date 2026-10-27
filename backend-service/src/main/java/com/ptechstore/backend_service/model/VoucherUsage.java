package com.ptechstore.backend_service.model;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Entity
@Table(name = "voucher_usage")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class VoucherUsage extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @JoinColumn(name = "voucher_id")
    @ManyToOne
    Voucher voucher;

    @ManyToOne
    @JoinColumn(name = "order_id")
    Order order;

    @Column(name = "used_at")
    LocalDateTime usedAt;
}
