package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.model.ProductReview;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductReviewRepository extends JpaRepository<ProductReview, String> {
    @EntityGraph(attributePaths = {"user", "product", "orderItem"})
    List<ProductReview> findAllByProduct_IdAndStatusOrderByCreatedAtDesc(String productId, ModerationStatus status);

    @EntityGraph(attributePaths = {"user", "product", "orderItem"})
    List<ProductReview> findAllByUser_IdOrderByCreatedAtDesc(String userId);

    @EntityGraph(attributePaths = {"user", "product", "orderItem"})
    List<ProductReview> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"user", "product", "orderItem"})
    List<ProductReview> findAllByStatusOrderByCreatedAtDesc(ModerationStatus status);

    @Query("SELECT r.product.id, AVG(r.rating) FROM ProductReview r " +
           "WHERE r.status = com.ptechstore.backend_service.common.type.ModerationStatus.APPROVED " +
           "GROUP BY r.product.id")
    List<Object[]> findAverageRatingsByProduct();

    @Query("SELECT r.product.id, AVG(r.rating), COUNT(r.id) FROM ProductReview r " +
           "WHERE r.status = com.ptechstore.backend_service.common.type.ModerationStatus.APPROVED " +
           "GROUP BY r.product.id")
    List<Object[]> findRatingStatsByProduct();
}
