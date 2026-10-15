package com.ptechstore.backend_service.service.tier;

import com.ptechstore.backend_service.dto.request.TierRequest;
import com.ptechstore.backend_service.dto.response.TierResponse;

import java.util.List;

public interface ITierService {
    TierResponse create(TierRequest request);
    List<TierResponse> getAll();
    TierResponse getById(String id);
    TierResponse update(String id, TierRequest request);
    void delete(String id);
}
