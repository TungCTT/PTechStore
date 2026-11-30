package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.Product;
import com.ptechstore.backend_service.common.type.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, String> {
    Optional<Product> findByName(String name);
    boolean existsByName(String name);
    boolean existsByNameAndIdNot(String name, String id);
    boolean existsByBrand_Id(String brandId);
    boolean existsByCategory_Id(String categoryId);

    @Override
    @EntityGraph(attributePaths = {"brand", "category"})
    List<Product> findAll();

    @EntityGraph(attributePaths = {"brand", "category"})
    Optional<Product> findByIdAndStatus(String id, ProductStatus status);

    @EntityGraph(attributePaths = {"brand", "category"})
    List<Product> findAllByStatus(ProductStatus status);

    @EntityGraph(attributePaths = {"brand", "category"})
    @Query("""
            select p from Product p
            where p.status = :status
              and lower(p.name) like :keyword
              and (:categoryId is null or p.category.id = :categoryId)
              and (:brandId is null or p.brand.id = :brandId)
            """)
    Page<Product> search(@Param("status") ProductStatus status,
                         @Param("keyword") String keyword,
                         @Param("categoryId") String categoryId,
                         @Param("brandId") String brandId,
                         Pageable pageable);

    @EntityGraph(attributePaths = {"brand", "category"})
    @Query("""
            select p from Product p
            where p.status = :status
              and lower(p.name) like :keyword
              and (:categoryId is null or p.category.id = :categoryId)
              and (:brandId is null or p.brand.id = :brandId)
              and (:minPrice is null or exists (
                    select 1 from ProductVariant pvMin
                    where pvMin.product = p and pvMin.price >= :minPrice
              ))
              and (:maxPrice is null or exists (
                    select 1 from ProductVariant pvMax
                    where pvMax.product = p and pvMax.price <= :maxPrice
              ))
            order by (select coalesce(min(pv.price), 0) from ProductVariant pv where pv.product = p) asc
            """)
    Page<Product> filterByPriceAsc(@Param("status") ProductStatus status,
                                   @Param("keyword") String keyword,
                                   @Param("categoryId") String categoryId,
                                   @Param("brandId") String brandId,
                                   @Param("minPrice") BigDecimal minPrice,
                                   @Param("maxPrice") BigDecimal maxPrice,
                                   Pageable pageable);

    @EntityGraph(attributePaths = {"brand", "category"})
    @Query("""
            select p from Product p
            where p.status = :status
              and lower(p.name) like :keyword
              and (:categoryId is null or p.category.id = :categoryId)
              and (:brandId is null or p.brand.id = :brandId)
              and (:minPrice is null or exists (
                    select 1 from ProductVariant pvMin
                    where pvMin.product = p and pvMin.price >= :minPrice
              ))
              and (:maxPrice is null or exists (
                    select 1 from ProductVariant pvMax
                    where pvMax.product = p and pvMax.price <= :maxPrice
              ))
            order by (select coalesce(min(pv.price), 0) from ProductVariant pv where pv.product = p) desc
            """)
    Page<Product> filterByPriceDesc(@Param("status") ProductStatus status,
                                    @Param("keyword") String keyword,
                                    @Param("categoryId") String categoryId,
                                    @Param("brandId") String brandId,
                                    @Param("minPrice") BigDecimal minPrice,
                                    @Param("maxPrice") BigDecimal maxPrice,
                                    Pageable pageable);
}
