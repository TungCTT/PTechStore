package com.ptechstore.backend_service.service.usertier;

import com.ptechstore.backend_service.dto.request.UserTierCreationRequest;
import com.ptechstore.backend_service.dto.request.UserTierPointsRequest;
import com.ptechstore.backend_service.dto.request.UserTierUpdateRequest;
import com.ptechstore.backend_service.dto.response.PointTransactionResponse;
import com.ptechstore.backend_service.dto.response.UserTierResponse;

import java.util.List;

public interface IUserTierService {
    UserTierResponse create(UserTierCreationRequest request);
    List<UserTierResponse> getAll();
    UserTierResponse getById(String id);
    UserTierResponse getByUserId(String userId);
    UserTierResponse getMyTier();
    List<PointTransactionResponse> getMyPointHistory();
    UserTierResponse update(String id, UserTierUpdateRequest request);
    UserTierResponse addPoints(String id, UserTierPointsRequest request);
    void delete(String id);
}
