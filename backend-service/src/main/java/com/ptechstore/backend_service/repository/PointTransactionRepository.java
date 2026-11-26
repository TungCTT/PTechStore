package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.common.type.PointTransactionType;
import com.ptechstore.backend_service.model.PointTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PointTransactionRepository extends JpaRepository<PointTransaction, String> {
    boolean existsByOrder_IdAndType(String orderId, PointTransactionType type);
    Optional<PointTransaction> findByOrder_IdAndType(String orderId, PointTransactionType type);
    List<PointTransaction> findAllByUser_IdOrderByCreatedAtDesc(String userId);
}
