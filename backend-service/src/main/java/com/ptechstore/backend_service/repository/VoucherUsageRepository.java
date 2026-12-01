package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.VoucherUsage;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface VoucherUsageRepository extends JpaRepository<VoucherUsage, String> {
    long countByVoucher_Id(String voucherId);
    boolean existsByVoucher_Id(String voucherId);
    boolean existsByVoucher_IdAndOrder_User_Id(String voucherId, String userId);
    Optional<VoucherUsage> findByOrder_Id(String orderId);

    @EntityGraph(attributePaths = {"voucher"})
    List<VoucherUsage> findAllByOrder_IdIn(Collection<String> orderIds);
}
