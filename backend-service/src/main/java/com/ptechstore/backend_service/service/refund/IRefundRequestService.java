package com.ptechstore.backend_service.service.refund;

import com.ptechstore.backend_service.common.type.RefundStatus;
import com.ptechstore.backend_service.dto.request.RefundRequestCreationRequest;
import com.ptechstore.backend_service.dto.request.RefundStatusUpdateRequest;
import com.ptechstore.backend_service.dto.response.RefundEligibilityResponse;
import com.ptechstore.backend_service.dto.response.RefundRequestResponse;

import java.util.List;

public interface IRefundRequestService {
    RefundEligibilityResponse checkEligibility(String orderCode);

    RefundRequestResponse create(RefundRequestCreationRequest request);

    List<RefundRequestResponse> getMyRequests();

    List<RefundRequestResponse> getAll(RefundStatus status);

    RefundRequestResponse getById(String id);

    RefundRequestResponse updateStatus(String id, RefundStatusUpdateRequest request);

    RefundRequestResponse cancelMyRequest(String id);
}
