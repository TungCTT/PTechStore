package com.ptechstore.backend_service.service.usertier;

import com.ptechstore.backend_service.common.type.PointTransactionType;
import com.ptechstore.backend_service.dto.request.UserTierCreationRequest;
import com.ptechstore.backend_service.dto.request.UserTierPointsRequest;
import com.ptechstore.backend_service.dto.request.UserTierUpdateRequest;
import com.ptechstore.backend_service.dto.response.PointTransactionResponse;
import com.ptechstore.backend_service.dto.response.UserTierResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.PointTransaction;
import com.ptechstore.backend_service.model.Tier;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.model.UserTier;
import com.ptechstore.backend_service.repository.PointTransactionRepository;
import com.ptechstore.backend_service.repository.TierRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.repository.UserTierRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class UserTierService implements IUserTierService {
    UserTierRepository userTierRepository;
    UserRepository userRepository;
    TierRepository tierRepository;
    PointTransactionRepository pointTransactionRepository;
    ILoyaltyPointService loyaltyPointService;

    @Override
    @Transactional
    public UserTierResponse create(UserTierCreationRequest request) {
        if (userTierRepository.existsByUser_Id(request.getUserId()))
            throw new AppException(ErrorCode.USER_TIER_EXISTED);

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        Tier tier = tierRepository.findById(request.getTierId())
                .orElseThrow(() -> new AppException(ErrorCode.TIER_NOT_EXISTED));

        UserTier userTier = new UserTier();
        userTier.setUser(user);
        userTier.setTier(tier);
        userTier.setPoints(request.getPoints() == null ? 0 : request.getPoints());

        return toResponse(userTierRepository.save(userTier));
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserTierResponse> getAll() {
        List<Tier> orderedTiers = tierRepository.findAllByOrderByMinPointsAsc();
        return userTierRepository.findAll().stream()
                .map(ut -> toResponse(ut, orderedTiers))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public UserTierResponse getById(String id) {
        return toResponse(findUserTier(id));
    }

    @Override
    @Transactional(readOnly = true)
    public UserTierResponse getByUserId(String userId) {
        return toResponse(userTierRepository.findByUser_Id(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_TIER_NOT_EXISTED)));
    }

    @Override
    @Transactional
    public UserTierResponse getMyTier() {
        User currentUser = getCurrentUser();
        UserTier userTier = loyaltyPointService.ensureUserTierInitialized(currentUser)
                .orElseThrow(() -> new AppException(ErrorCode.USER_TIER_NOT_EXISTED));
        return toResponse(userTier);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PointTransactionResponse> getMyPointHistory() {
        User currentUser = getCurrentUser();
        return loyaltyPointService.getPointHistoryByUserId(currentUser.getId());
    }

    @Override
    @Transactional
    public UserTierResponse update(String id, UserTierUpdateRequest request) {
        UserTier userTier = findUserTier(id);
        int balanceBefore = userTier.getPoints() == null ? 0 : userTier.getPoints();
        String tierBefore = userTier.getTier() != null ? userTier.getTier().getTierName() : null;

        if (request.getPoints() != null) {
            userTier.setPoints(request.getPoints());
        }

        if (request.getTierId() != null) {
            Tier tier = tierRepository.findById(request.getTierId())
                    .orElseThrow(() -> new AppException(ErrorCode.TIER_NOT_EXISTED));
            userTier.setTier(tier);
        } else if (request.getPoints() != null) {
            loyaltyPointService.resolveTierForPoints(request.getPoints())
                    .ifPresent(userTier::setTier);
        }

        UserTier saved = userTierRepository.save(userTier);
        int balanceAfter = saved.getPoints() == null ? 0 : saved.getPoints();
        if (request.getPoints() != null && balanceAfter != balanceBefore) {
            pointTransactionRepository.save(PointTransaction.builder()
                    .user(saved.getUser())
                    .type(PointTransactionType.MANUAL_ADJUST)
                    .pointsDelta(balanceAfter - balanceBefore)
                    .balanceBefore(balanceBefore)
                    .balanceAfter(balanceAfter)
                    .tierBefore(tierBefore)
                    .tierAfter(saved.getTier() != null ? saved.getTier().getTierName() : tierBefore)
                    .note("Điều chỉnh điểm thành viên bởi quản trị viên")
                    .build());
        }

        return toResponse(saved);
    }

    @Override
    @Transactional
    public UserTierResponse addPoints(String id, UserTierPointsRequest request) {
        if (request.getPoints() == null || request.getPoints() <= 0) {
            throw new AppException(ErrorCode.INVALID_POINTS);
        }

        UserTier userTier = findUserTier(id);
        int balanceBefore = userTier.getPoints() == null ? 0 : userTier.getPoints();
        int balanceAfter = balanceBefore + request.getPoints();
        String tierBefore = userTier.getTier() != null ? userTier.getTier().getTierName() : null;

        Tier resolvedTier = loyaltyPointService.resolveTierForPoints(balanceAfter)
                .orElse(userTier.getTier());
        String tierAfter = resolvedTier != null ? resolvedTier.getTierName() : tierBefore;

        userTier.setPoints(balanceAfter);
        if (resolvedTier != null) {
            userTier.setTier(resolvedTier);
        }
        UserTier saved = userTierRepository.save(userTier);

        pointTransactionRepository.save(PointTransaction.builder()
                .user(saved.getUser())
                .type(PointTransactionType.MANUAL_ADJUST)
                .pointsDelta(request.getPoints())
                .balanceBefore(balanceBefore)
                .balanceAfter(balanceAfter)
                .tierBefore(tierBefore)
                .tierAfter(tierAfter)
                .note("Cộng điểm thành viên bởi quản trị viên")
                .build());

        return toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(String id) {
        if (!userTierRepository.existsById(id))
            throw new AppException(ErrorCode.USER_TIER_NOT_EXISTED);

        userTierRepository.deleteById(id);
    }

    private UserTier findUserTier(String id) {
        return userTierRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_TIER_NOT_EXISTED));
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private UserTierResponse toResponse(UserTier userTier) {
        return toResponse(userTier, tierRepository.findAllByOrderByMinPointsAsc());
    }

    private UserTierResponse toResponse(UserTier userTier, List<Tier> orderedTiers) {
        int points = userTier.getPoints() == null ? 0 : userTier.getPoints();
        Tier currentTier = userTier.getTier();

        Tier nextTier = orderedTiers.stream()
                .filter(t -> t.getMinPoints() != null && t.getMinPoints() > points)
                .findFirst()
                .orElse(null);

        Integer pointsToNextTier = nextTier != null
                ? Math.max(0, nextTier.getMinPoints() - points)
                : 0;

        return UserTierResponse.builder()
                .id(userTier.getId())
                .userId(userTier.getUser().getId())
                .userFullName(userTier.getUser().getFullName())
                .tierId(currentTier != null ? currentTier.getId() : null)
                .tierName(currentTier != null ? currentTier.getTierName() : null)
                .points(points)
                .discountRate(currentTier != null ? currentTier.getDiscountRate() : null)
                .nextTierName(nextTier != null ? nextTier.getTierName() : null)
                .pointsToNextTier(pointsToNextTier)
                .build();
    }
}
