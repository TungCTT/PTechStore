package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.StockEntryItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockEntryItemRepository extends JpaRepository<StockEntryItem, String> {
    List<StockEntryItem> findAllByStockEntry_Id(String stockEntryId);
    List<StockEntryItem> findAllByVariant_Id(String variantId);
    void deleteAllByStockEntry_Id(String stockEntryId);
}
