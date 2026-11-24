package com.ptechstore.backend_service.service.voucher;

import com.ptechstore.backend_service.common.type.DiscountType;
import com.ptechstore.backend_service.dto.request.VoucherRequest;
import com.ptechstore.backend_service.dto.response.VoucherApplyResponse;
import com.ptechstore.backend_service.dto.response.VoucherResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.model.UserVoucher;
import com.ptechstore.backend_service.model.Voucher;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.repository.UserVoucherRepository;
import com.ptechstore.backend_service.repository.VoucherRepository;
import com.ptechstore.backend_service.repository.VoucherUsageRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class VoucherService implements IVoucherService {
    VoucherRepository voucherRepository;
    VoucherUsageRepository voucherUsageRepository;
    UserVoucherRepository userVoucherRepository;
    UserRepository userRepository;

    @Override
    public VoucherResponse create(VoucherRequest request) {
        validateVoucherRequest(request, null);

        Voucher voucher = new Voucher();
        applyRequest(voucher, request);
        return toResponse(voucherRepository.save(voucher));
    }

    @Override
    public List<VoucherResponse> getAll() {
        return voucherRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public List<VoucherResponse> getAvailableVouchers() {
        return voucherRepository.findAll().stream()
                .map(this::toResponse)
                .filter(VoucherResponse::isValid)
                .toList();
    }

    @Override
    @Transactional
    public VoucherResponse collectVoucher(String code) {
        User currentUser = getCurrentUser();
        Voucher voucher = voucherRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new AppException(ErrorCode.VOUCHER_NOT_EXISTED));

        if (Boolean.FALSE.equals(voucher.getIsActive()))
            throw new AppException(ErrorCode.VOUCHER_INACTIVE);

        LocalDate today = LocalDate.now();
        if (voucher.getStartDate() != null && today.isBefore(voucher.getStartDate()))
            throw new AppException(ErrorCode.VOUCHER_EXPIRED_OR_NOT_STARTED);
        if (voucher.getEndDate() != null && today.isAfter(voucher.getEndDate()))
            throw new AppException(ErrorCode.VOUCHER_EXPIRED_OR_NOT_STARTED);

        long usedCount = voucherUsageRepository.countByVoucher_Id(voucher.getId());
        if (voucher.getUsageLimit() != null && usedCount >= voucher.getUsageLimit())
            throw new AppException(ErrorCode.VOUCHER_USAGE_LIMIT_EXCEEDED);

        if (!userVoucherRepository.existsByUser_IdAndVoucher_Id(currentUser.getId(), voucher.getId())) {
            userVoucherRepository.save(UserVoucher.builder()
                    .user(currentUser)
                    .voucher(voucher)
                    .collectedAt(LocalDateTime.now())
                    .build());
        }

        return toResponse(voucher);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VoucherResponse> getMyVouchers() {
        User currentUser = getCurrentUser();
        return userVoucherRepository.findAllByUser_IdOrderByCollectedAtDesc(currentUser.getId())
                .stream()
                .map(uv -> toResponse(uv.getVoucher()))
                .filter(VoucherResponse::isValid)
                .toList();
    }

    @Override
    public VoucherResponse getById(String id) {
        return toResponse(findVoucher(id));
    }

    @Override
    public VoucherResponse getByCode(String code) {
        Voucher voucher = voucherRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new AppException(ErrorCode.VOUCHER_NOT_EXISTED));
        return toResponse(voucher);
    }

    @Override
    public VoucherResponse update(String id, VoucherRequest request) {
        Voucher voucher = findVoucher(id);
        validateVoucherRequest(request, id);

        applyRequest(voucher, request);
        return toResponse(voucherRepository.save(voucher));
    }

    @Override
    @Transactional
    public void delete(String id) {
        findVoucher(id);
        if (voucherUsageRepository.existsByVoucher_Id(id))
            throw new AppException(ErrorCode.VOUCHER_IN_USE);

        userVoucherRepository.deleteAllByVoucher_Id(id);
        voucherRepository.deleteById(id);
    }

    @Override
    public VoucherApplyResponse previewDiscount(String code, BigDecimal itemsSubtotal) {
        User currentUser = getCurrentUser();
        Voucher voucher = voucherRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new AppException(ErrorCode.VOUCHER_NOT_EXISTED));

        BigDecimal discountAmount = calculateAndValidateForUser(voucher, currentUser.getId(), itemsSubtotal);
        BigDecimal finalSubtotal = itemsSubtotal.subtract(discountAmount).max(BigDecimal.ZERO);

        return VoucherApplyResponse.builder()
                .voucherId(voucher.getId())
                .code(voucher.getCode())
                .itemsSubtotal(itemsSubtotal)
                .discountAmount(discountAmount)
                .finalSubtotal(finalSubtotal)
                .build();
    }

    @Override
    public BigDecimal calculateVoucherDiscount(Voucher voucher, BigDecimal itemsSubtotal) {
        if (itemsSubtotal == null || itemsSubtotal.compareTo(BigDecimal.ZERO) <= 0)
            return BigDecimal.ZERO;

        BigDecimal discount;
        if (voucher.getType() == DiscountType.PERCENTAGE) {
            discount = itemsSubtotal.multiply(voucher.getValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            if (voucher.getMaxDiscount() != null && discount.compareTo(voucher.getMaxDiscount()) > 0) {
                discount = voucher.getMaxDiscount();
            }
        } else {
            discount = voucher.getValue();
        }

        return discount.min(itemsSubtotal);
    }

    public BigDecimal calculateAndValidateForUser(Voucher voucher, String userId, BigDecimal itemsSubtotal) {
        if (Boolean.FALSE.equals(voucher.getIsActive()))
            throw new AppException(ErrorCode.VOUCHER_INACTIVE);

        LocalDate today = LocalDate.now();
        if (voucher.getStartDate() != null && today.isBefore(voucher.getStartDate()))
            throw new AppException(ErrorCode.VOUCHER_EXPIRED_OR_NOT_STARTED);
        if (voucher.getEndDate() != null && today.isAfter(voucher.getEndDate()))
            throw new AppException(ErrorCode.VOUCHER_EXPIRED_OR_NOT_STARTED);

        long usedCount = voucherUsageRepository.countByVoucher_Id(voucher.getId());
        if (voucher.getUsageLimit() != null && usedCount >= voucher.getUsageLimit())
            throw new AppException(ErrorCode.VOUCHER_USAGE_LIMIT_EXCEEDED);

        if (userId != null && voucherUsageRepository.existsByVoucher_IdAndOrder_User_Id(voucher.getId(), userId))
            throw new AppException(ErrorCode.VOUCHER_ALREADY_USED_BY_USER);

        if (voucher.getMinOrderValue() != null && itemsSubtotal.compareTo(voucher.getMinOrderValue()) < 0)
            throw new AppException(ErrorCode.VOUCHER_MIN_ORDER_NOT_MET);

        return calculateVoucherDiscount(voucher, itemsSubtotal);
    }

    private Voucher findVoucher(String id) {
        return voucherRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.VOUCHER_NOT_EXISTED));
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private void validateVoucherRequest(VoucherRequest request, String excludeId) {
        if (request.getEndDate().isBefore(request.getStartDate()))
            throw new AppException(ErrorCode.INVALID_DATE_RANGE);

        if (request.getValue() == null || request.getValue().compareTo(BigDecimal.ZERO) <= 0)
            throw new AppException(ErrorCode.INVALID_DISCOUNT_VALUE);

        if (request.getType() == DiscountType.PERCENTAGE
                && request.getValue().compareTo(BigDecimal.valueOf(100)) > 0)
            throw new AppException(ErrorCode.INVALID_DISCOUNT_VALUE);

        String normalizedCode = request.getCode().trim().toUpperCase();
        boolean duplicated = excludeId == null
                ? voucherRepository.existsByCodeIgnoreCase(normalizedCode)
                : voucherRepository.existsByCodeIgnoreCaseAndIdNot(normalizedCode, excludeId);

        if (duplicated)
            throw new AppException(ErrorCode.VOUCHER_EXISTED);
    }

    private void applyRequest(Voucher voucher, VoucherRequest request) {
        voucher.setCode(request.getCode().trim().toUpperCase());
        voucher.setType(request.getType());
        voucher.setValue(request.getValue());
        voucher.setMinOrderValue(request.getMinOrderValue() == null ? BigDecimal.ZERO : request.getMinOrderValue());
        voucher.setMaxDiscount(request.getMaxDiscount());
        voucher.setUsageLimit(request.getUsageLimit());
        voucher.setStartDate(request.getStartDate());
        voucher.setEndDate(request.getEndDate());
        voucher.setIsActive(request.getIsActive() == null ? Boolean.TRUE : request.getIsActive());
    }

    private VoucherResponse toResponse(Voucher voucher) {
        long usedCount = voucherUsageRepository.countByVoucher_Id(voucher.getId());
        LocalDate today = LocalDate.now();
        boolean withinDate = (voucher.getStartDate() == null || !today.isBefore(voucher.getStartDate()))
                && (voucher.getEndDate() == null || !today.isAfter(voucher.getEndDate()));
        boolean withinLimit = voucher.getUsageLimit() == null || usedCount < voucher.getUsageLimit();
        boolean active = !Boolean.FALSE.equals(voucher.getIsActive());

        return VoucherResponse.builder()
                .id(voucher.getId())
                .code(voucher.getCode())
                .type(voucher.getType())
                .value(voucher.getValue())
                .minOrderValue(voucher.getMinOrderValue())
                .maxDiscount(voucher.getMaxDiscount())
                .usageLimit(voucher.getUsageLimit())
                .usedCount(usedCount)
                .startDate(voucher.getStartDate())
                .endDate(voucher.getEndDate())
                .isActive(active)
                .valid(active && withinDate && withinLimit)
                .build();
    }
}
