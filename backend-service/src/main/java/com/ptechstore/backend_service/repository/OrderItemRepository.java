package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.model.OrderItem;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, String> {
    List<OrderItem> findAllByOrder_Id(String orderId);

    @EntityGraph(attributePaths = {"variant"})
    List<OrderItem> findAllByOrder_IdIn(Collection<String> orderIds);
    boolean existsByOrder_User_IdAndOrder_StatusAndVariant_Product_Id(
            String userId,
            OrderStatus status,
            String productId
    );
    Optional<OrderItem> findFirstByOrder_User_IdAndOrder_StatusAndVariant_Product_IdOrderByCreatedAtDesc(
            String userId,
            OrderStatus status,
            String productId
    );

    @Query("SELECT oi.variant.product.id, SUM(oi.quantity) FROM OrderItem oi " +
           "WHERE oi.order.status <> com.ptechstore.backend_service.common.type.OrderStatus.CANCELLED " +
           "GROUP BY oi.variant.product.id")
    List<Object[]> findSoldQuantitiesByProduct();

    @Query("SELECT DISTINCT oi.variant.product.id FROM OrderItem oi " +
           "WHERE oi.order.user.id = :userId " +
           "AND oi.order.status <> com.ptechstore.backend_service.common.type.OrderStatus.CANCELLED")
    List<String> findProductIdsPurchasedByUser(@Param("userId") String userId);
}
