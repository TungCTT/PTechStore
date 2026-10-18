package com.ptechstore.backend_service.service.brand;

import com.ptechstore.backend_service.dto.request.BrandRequest;
import com.ptechstore.backend_service.dto.response.BrandResponse;

import java.util.List;

public interface IBrandService {
    BrandResponse create(BrandRequest request);
    List<BrandResponse> getAll();
    BrandResponse getById(String id);
    BrandResponse update(String id, BrandRequest request);
    void delete(String id);
}
