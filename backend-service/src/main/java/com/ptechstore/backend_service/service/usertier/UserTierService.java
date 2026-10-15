package com.ptechstore.backend_service.service.usertier;

import com.ptechstore.backend_service.dto.request.UserTierCreationRequest;
import com.ptechstore.backend_service.dto.request.UserTierPointsRequest;
import com.ptechstore.backend_service.dto.request.UserTierUpdateRequest;
import com.ptechstore.backend_service.dto.response.UserTierResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Tier;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.model.UserTier;
import com.ptechstore.backend_service.repository.TierRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.repository.UserTierRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class UserTierService implements IUserTierService {
    UserTierRepository userTierRepository;
    UserRepository userRepository;
    TierRepository tierRepository;

    @Override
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
    public List<UserTierResponse> getAll() {
        return userTierRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public UserTierResponse getById(String id) {
        return toResponse(findUserTier(id));
    }

    @Override
    public UserTierResponse getByUserId(String userId) {
        return toResponse(userTierRepository.findByUser_Id(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_TIER_NOT_EXISTED)));
    }

    @Override
    public UserTierResponse update(String id, UserTierUpdateRequest request) {
        UserTier userTier = findUserTier(id);

        if (request.getTierId() != null) {
            Tier tier = tierRepository.findById(request.getTierId())
                    .orElseThrow(() -> new AppException(ErrorCode.TIER_NOT_EXISTED));
            userTier.setTier(tier);
        }

        if (request.getPoints() != null)
            userTier.setPoints(request.getPoints());

        return toResponse(userTierRepository.save(userTier));
    }

    @Override
    public UserTierResponse addPoints(String id, UserTierPointsRequest request) {
        UserTier userTier = findUserTier(id);
        userTier.setPoints(userTier.getPoints() + request.getPoints());

        return toResponse(userTierRepository.save(userTier));
    }

    @Override
    public void delete(String id) {
        if (!userTierRepository.existsById(id))
            throw new AppException(ErrorCode.USER_TIER_NOT_EXISTED);

        userTierRepository.deleteById(id);
    }

    private UserTier findUserTier(String id) {
        return userTierRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_TIER_NOT_EXISTED));
    }

    private UserTierResponse toResponse(UserTier userTier) {
        return UserTierResponse.builder()
                .id(userTier.getId())
                .userId(userTier.getUser().getId())
                .userFullName(userTier.getUser().getFullName())
                .tierId(userTier.getTier().getId())
                .tierName(userTier.getTier().getTierName())
                .points(userTier.getPoints())
                .build();
    }
}
