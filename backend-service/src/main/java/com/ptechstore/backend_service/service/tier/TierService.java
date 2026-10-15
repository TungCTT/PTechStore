package com.ptechstore.backend_service.service.tier;

import com.ptechstore.backend_service.dto.request.TierRequest;
import com.ptechstore.backend_service.dto.response.TierResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Tier;
import com.ptechstore.backend_service.repository.TierRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class TierService implements ITierService {
    TierRepository tierRepository;

    @Override
    public TierResponse create(TierRequest request) {
        if (tierRepository.existsByTierName(request.getTierName()))
            throw new AppException(ErrorCode.TIER_EXISTED);

        Tier tier = new Tier();
        applyRequest(tier, request);

        return toResponse(tierRepository.save(tier));
    }

    @Override
    public List<TierResponse> getAll() {
        return tierRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public TierResponse getById(String id) {
        return toResponse(findTier(id));
    }

    @Override
    public TierResponse update(String id, TierRequest request) {
        Tier tier = findTier(id);
        applyRequest(tier, request);

        return toResponse(tierRepository.save(tier));
    }

    @Override
    public void delete(String id) {
        if (!tierRepository.existsById(id))
            throw new AppException(ErrorCode.TIER_NOT_EXISTED);

        tierRepository.deleteById(id);
    }

    private Tier findTier(String id) {
        return tierRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.TIER_NOT_EXISTED));
    }

    private void applyRequest(Tier tier, TierRequest request) {
        tier.setTierName(request.getTierName());
        tier.setMinPoints(request.getMinPoints());
        tier.setDiscountRate(request.getDiscountRate());
        tier.setDescription(request.getDescription());
    }

    private TierResponse toResponse(Tier tier) {
        return TierResponse.builder()
                .id(tier.getId())
                .tierName(tier.getTierName())
                .minPoints(tier.getMinPoints())
                .discountRate(tier.getDiscountRate())
                .description(tier.getDescription())
                .build();
    }
}
