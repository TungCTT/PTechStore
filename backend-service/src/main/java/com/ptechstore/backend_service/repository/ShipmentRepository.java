package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.common.type.ShipmentStatus;
import com.ptechstore.backend_service.model.Shipment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface ShipmentRepository extends JpaRepository<Shipment, String> {
    Optional<Shipment> findFirstByOrder_IdOrderByCreatedAtDesc(String orderId);

    Optional<Shipment> findFirstByOrder_IdAndStatusInAndDeliveredAtIsNotNullOrderByDeliveredAtDesc(
            String orderId,
            Collection<ShipmentStatus> statuses
    );

    List<Shipment> findAllByOrder_IdOrderByCreatedAtDesc(String orderId);

    List<Shipment> findAllByOrder_IdInOrderByCreatedAtDesc(Collection<String> orderIds);

    boolean existsByOrder_Id(String orderId);
}
