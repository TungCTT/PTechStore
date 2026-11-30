package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.ProductImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface ProductImageRepository extends JpaRepository<ProductImage, String> {
    List<ProductImage> findAllByProduct_Id(String productId);
    List<ProductImage> findAllByProduct_IdIn(Collection<String> productIds);
}
