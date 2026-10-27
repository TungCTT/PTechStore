package com.ptechstore.backend_service.model;


import com.ptechstore.backend_service.common.type.DiscountType;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "voucher")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class Voucher {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;
    String code;
    DiscountType type;
    @Column(precision = 15, scale = 2)
    BigDecimal value;
    @Column(name = "min_order_value", precision = 15, scale = 2)
    BigDecimal minorderValue;
    @Column(name = "max_discount", precision = 15, scale = 2, nullable = true)
    BigDecimal maxDiscount;
    LocalDate startDate;
    LocalDate endDate;
}
