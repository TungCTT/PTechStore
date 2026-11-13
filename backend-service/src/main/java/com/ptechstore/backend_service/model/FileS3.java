package com.ptechstore.backend_service.model;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Entity
@Table(name = "file_s3")
@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FileS3 extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    String id;

    @Column(name = "name", nullable = false, length = 255)
    String name;

    @Column(name = "file_key", nullable = false, length = 255)
    String fileKey;

    @Column(name = "file_url", nullable = false, length = 500)
    String fileUrl;
}

