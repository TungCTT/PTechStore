package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, String> {
    Optional<Payment> findByTransactionCode(String s);
    Optional<Payment> findFirstByOrder_IdAndStatusOrderByPaidAtDesc(String orderId, PaymentStatus status);
}
