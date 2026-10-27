package com.ptechstore.backend_service.model;

import com.ptechstore.backend_service.common.type.DiscountType;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;

@Entity
@Table(name = "promotion_item")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class PromotionItem extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne
    @JoinColumn(name = "promotion_id")
    Promotion promotion;

    @ManyToOne
    @JoinColumn(name = "variant_id")
    ProductVariant productVariant;

    @Enumerated(EnumType.STRING)
    DiscountType type;

    @Column(precision = 15, scale = 2)
    BigDecimal value;
}
