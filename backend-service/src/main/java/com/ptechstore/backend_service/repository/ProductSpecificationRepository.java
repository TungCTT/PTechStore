package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.ProductSpecification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface ProductSpecificationRepository extends JpaRepository<ProductSpecification, String> {
    List<ProductSpecification> findAllByProduct_Id(String productId);
    List<ProductSpecification> findAllByProduct_IdIn(Collection<String> productIds);
    void deleteAllByProduct_Id(String productId);
}
