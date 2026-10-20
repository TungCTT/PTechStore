package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.StockEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockEntryRepository extends JpaRepository<StockEntry, String> {
    List<StockEntry> findAllBySupplier_IdOrderByEntryDateDesc(String supplierId);
    List<StockEntry> findAllByAdmin_IdOrderByEntryDateDesc(String adminId);
    List<StockEntry> findAllByOrderByEntryDateDesc();
    boolean existsBySupplier_Id(String supplierId);
}
