package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.Brand;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BrandRepository extends JpaRepository<Brand, String> {
    Optional<Brand> findByName(String name);
    Optional<Brand> findBySlug(String slug);
    boolean existsByName(String name);
    boolean existsBySlug(String slug);
    boolean existsByNameAndIdNot(String name, String id);
    boolean existsBySlugAndIdNot(String slug, String id);

}
