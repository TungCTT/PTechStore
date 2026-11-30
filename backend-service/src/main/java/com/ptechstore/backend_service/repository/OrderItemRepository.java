package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.common.type.OrderStatus;
import com.ptechstore.backend_service.model.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, String> {
    List<OrderItem> findAllByOrder_Id(String orderId);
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
}
