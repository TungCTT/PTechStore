package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.PromotionItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

@Repository
public interface PromotionItemRepository extends JpaRepository<PromotionItem, String> {
    List<PromotionItem> findAllByPromotion_Id(String promotionId);

    @Query("SELECT pi FROM PromotionItem pi WHERE pi.productVariant.id = :variantId " +
            "AND pi.promotion.startDate <= :today AND pi.promotion.endDate >= :today")
    List<PromotionItem> findActivePromotionsByVariantId(
            @Param("variantId") String variantId,
            @Param("today") LocalDate today
    );

    @Query("SELECT pi FROM PromotionItem pi JOIN FETCH pi.productVariant " +
            "WHERE pi.productVariant.id IN :variantIds " +
            "AND pi.promotion.startDate <= :today AND pi.promotion.endDate >= :today")
    List<PromotionItem> findActivePromotionsByVariantIds(
            @Param("variantIds") Collection<String> variantIds,
            @Param("today") LocalDate today
    );
}
