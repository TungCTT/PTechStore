package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.common.type.RefundStatus;
import com.ptechstore.backend_service.model.RefundRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface RefundRequestRepository extends JpaRepository<RefundRequest, String> {
    Optional<RefundRequest> findByTicketCode(String ticketCode);

    boolean existsByTicketCode(String ticketCode);

    boolean existsByOrder_IdAndStatusIn(String orderId, Collection<RefundStatus> statuses);

    Optional<RefundRequest> findFirstByOrder_IdAndStatusInOrderByCreatedAtDesc(
            String orderId,
            Collection<RefundStatus> statuses
    );

    List<RefundRequest> findAllByUser_IdOrderByCreatedAtDesc(String userId);

    List<RefundRequest> findAllByOrderByCreatedAtDesc();

    List<RefundRequest> findAllByStatusOrderByCreatedAtDesc(RefundStatus status);
}
