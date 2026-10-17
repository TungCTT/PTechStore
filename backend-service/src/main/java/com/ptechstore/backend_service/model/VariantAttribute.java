package com.ptechstore.backend_service.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "variant_attribute")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class VariantAttribute extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(nullable = false, length = 100)
    String name;

    @Column(length = 255)
    String value;

    @ManyToOne(fetch = FetchType.LAZY, optional = false, cascade = CascadeType.REMOVE)
    @JoinColumn(name = "product_variant_id")
    ProductVariant productVariant;
}
