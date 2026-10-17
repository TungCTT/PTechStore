package com.ptechstore.backend_service.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "brand")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Brand extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;
    @Column(name = "name", nullable = false, unique = true, length = 100)
    String name;
    @Column(name = "logo_url", length = 255)
    String logoUrl;
    @Column(name = "slug", nullable = false, unique = true, length = 100)
    String slug;
}
