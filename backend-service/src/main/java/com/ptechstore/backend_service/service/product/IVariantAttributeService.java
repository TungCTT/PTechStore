package com.ptechstore.backend_service.service.product;

import com.ptechstore.backend_service.dto.request.VariantAttributeBatchRequest;
import com.ptechstore.backend_service.dto.response.VariantAttributeResponse;

import java.util.List;

public interface IVariantAttributeService {
    List<VariantAttributeResponse> createAll(
            String productVariantId,
            VariantAttributeBatchRequest request
    );
    List<VariantAttributeResponse> getByProductVariantId(String productVariantId);
    List<VariantAttributeResponse> replaceAll(
            String productVariantId,
            VariantAttributeBatchRequest request
    );
    void delete(String id);
}
