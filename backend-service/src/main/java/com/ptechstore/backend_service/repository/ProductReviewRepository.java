package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import com.ptechstore.backend_service.model.ProductReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductReviewRepository extends JpaRepository<ProductReview, String> {
    List<ProductReview> findAllByProduct_IdAndStatusOrderByCreatedAtDesc(String productId, ModerationStatus status);
    List<ProductReview> findAllByUser_IdOrderByCreatedAtDesc(String userId);
    List<ProductReview> findAllByOrderByCreatedAtDesc();
    List<ProductReview> findAllByStatusOrderByCreatedAtDesc(ModerationStatus status);

    @Query("SELECT r.product.id, AVG(r.rating) FROM ProductReview r " +
           "WHERE r.status = com.ptechstore.backend_service.common.type.ModerationStatus.APPROVED " +
           "GROUP BY r.product.id")
    List<Object[]> findAverageRatingsByProduct();
}
