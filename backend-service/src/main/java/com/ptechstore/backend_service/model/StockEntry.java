package com.ptechstore.backend_service.model;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.time.LocalDateTime;

@Entity
@Table(name = "stock_entry")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class StockEntry extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false)
    Supplier supplier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "admin_id", nullable = false)
    User admin;

    @Column(name = "entry_date", nullable = false)
    LocalDateTime entryDate;

    @OneToMany(
            mappedBy = "stockEntry",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    java.util.List<StockEntryItem> stockEntryItems = new java.util.ArrayList<>();
}
