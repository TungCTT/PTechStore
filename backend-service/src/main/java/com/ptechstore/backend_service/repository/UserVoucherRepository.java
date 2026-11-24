package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.UserVoucher;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UserVoucherRepository extends JpaRepository<UserVoucher, String> {
    boolean existsByUser_IdAndVoucher_Id(String userId, String voucherId);

    List<UserVoucher> findAllByUser_IdOrderByCollectedAtDesc(String userId);

    void deleteAllByVoucher_Id(String voucherId);
}
