package com.ptechstore.backend_service.service.supplier;

import com.ptechstore.backend_service.dto.request.SupplierRequest;
import com.ptechstore.backend_service.dto.response.SupplierResponse;

import java.util.List;

public interface ISupplierService {
    SupplierResponse create(SupplierRequest request);
    List<SupplierResponse> getAll();
    SupplierResponse getById(String id);
    SupplierResponse update(String id, SupplierRequest request);
    void delete(String id);
}
