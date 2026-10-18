package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.common.type.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, String> {
    Optional<Product> findByName(String name);
    boolean existsByName(String name);
    boolean existsByNameAndIdNot(String name, String id);
    boolean existsByBrand_Id(String brandId);
    boolean existsByCategory_Id(String categoryId);

    Optional<Product> findByIdAndStatus(String id, ProductStatus status);

    List<Product> findAllByStatus(ProductStatus status);

    @Query("""
            select p from Product p
            where p.status = :status
              and (:keyword is null or lower(p.name) like lower(concat('%', :keyword, '%')))
              and (:categoryId is null or p.category.id = :categoryId)
              and (:brandId is null or p.brand.id = :brandId)
            """)
    Page<Product> search(@Param("status") ProductStatus status,
                         @Param("keyword") String keyword,
                         @Param("categoryId") String categoryId,
                         @Param("brandId") String brandId,
                         Pageable pageable);
}
