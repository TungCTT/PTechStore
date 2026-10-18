package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.VariantAttribute;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VariantAttributeRepository extends JpaRepository<VariantAttribute, String> {
    List<VariantAttribute> findAllByProductVariant_Id(String productVariantId);
    void deleteAllByProductVariant_Id(String productVariantId);
}
