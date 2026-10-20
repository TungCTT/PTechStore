package com.ptechstore.backend_service.service.stockentry;

import com.ptechstore.backend_service.dto.request.StockEntryCreationRequest;
import com.ptechstore.backend_service.dto.request.StockEntryUpdateRequest;
import com.ptechstore.backend_service.dto.response.StockEntryItemResponse;
import com.ptechstore.backend_service.dto.response.StockEntryResponse;

import java.util.List;

public interface IStockEntryService {
    StockEntryResponse create(StockEntryCreationRequest request);
    List<StockEntryResponse> getAll();
    StockEntryResponse getById(String id);
    List<StockEntryResponse> getBySupplierId(String supplierId);
    List<StockEntryItemResponse> getItemsByVariantId(String variantId);
    StockEntryResponse update(String id, StockEntryUpdateRequest request);
    void delete(String id);
}
