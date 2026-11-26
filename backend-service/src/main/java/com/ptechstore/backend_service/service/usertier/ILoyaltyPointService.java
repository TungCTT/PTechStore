package com.ptechstore.backend_service.service.usertier;

import com.ptechstore.backend_service.dto.response.PointTransactionResponse;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.RefundRequest;
import com.ptechstore.backend_service.model.Tier;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.model.UserTier;

import java.util.List;
import java.util.Optional;

public interface ILoyaltyPointService {
    Optional<UserTier> ensureUserTierInitialized(User user);
    int calculateOrderPoints(Order order);
    Optional<Tier> resolveTierForPoints(int points);
    void awardPointsForOrder(Order order);
    void revokePointsForOrder(Order order, RefundRequest refundRequest);
    List<PointTransactionResponse> getPointHistoryByUserId(String userId);
}
