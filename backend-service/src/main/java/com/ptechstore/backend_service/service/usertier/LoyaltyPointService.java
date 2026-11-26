package com.ptechstore.backend_service.service.usertier;

import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.PointTransactionType;
import com.ptechstore.backend_service.dto.response.PointTransactionResponse;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.PointTransaction;
import com.ptechstore.backend_service.model.RefundRequest;
import com.ptechstore.backend_service.model.Tier;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.model.UserTier;
import com.ptechstore.backend_service.repository.PointTransactionRepository;
import com.ptechstore.backend_service.repository.TierRepository;
import com.ptechstore.backend_service.repository.UserTierRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class LoyaltyPointService implements ILoyaltyPointService {

    UserTierRepository userTierRepository;
    TierRepository tierRepository;
    PointTransactionRepository pointTransactionRepository;

    @NonFinal
    @Value("${app.loyalty.vnd-per-point:100000}")
    long vndPerPoint = 100000L;

    @Override
    @Transactional
    public Optional<UserTier> ensureUserTierInitialized(User user) {
        if (user == null || user.getId() == null) {
            return Optional.empty();
        }

        Optional<UserTier> existing = userTierRepository.findByUser_Id(user.getId());
        if (existing.isPresent()) {
            return existing;
        }

        Optional<Tier> defaultTierOpt = resolveTierForPoints(0);
        if (defaultTierOpt.isEmpty()) {
            log.warn("Cannot initialize UserTier for user {} because no Tier records exist", user.getId());
            return Optional.empty();
        }

        UserTier userTier = new UserTier();
        userTier.setUser(user);
        userTier.setTier(defaultTierOpt.get());
        userTier.setPoints(0);

        try {
            return Optional.of(userTierRepository.save(userTier));
        } catch (DataIntegrityViolationException ex) {
            return userTierRepository.findByUser_Id(user.getId());
        }
    }

    @Override
    public int calculateOrderPoints(Order order) {
        if (order == null || order.getTotalAmount() == null || vndPerPoint <= 0) {
            return 0;
        }

        BigDecimal shippingFee = order.getShippingFee() == null ? BigDecimal.ZERO : order.getShippingFee();
        BigDecimal eligibleAmount = order.getTotalAmount().subtract(shippingFee).max(BigDecimal.ZERO);
        return eligibleAmount.divide(BigDecimal.valueOf(vndPerPoint), 0, RoundingMode.FLOOR).intValue();
    }

    @Override
    public Optional<Tier> resolveTierForPoints(int points) {
        int safePoints = Math.max(0, points);
        return tierRepository.findFirstByMinPointsLessThanEqualOrderByMinPointsDesc(safePoints)
                .or(tierRepository::findFirstByOrderByMinPointsAsc);
    }

    @Override
    @Transactional
    public void awardPointsForOrder(Order order) {
        if (order == null || order.getId() == null || order.getUser() == null
                || order.getPaymentStatus() != PaymentStatus.PAID) {
            return;
        }

        if (pointTransactionRepository.existsByOrder_IdAndType(order.getId(), PointTransactionType.EARN)) {
            return;
        }

        int earnedPoints = calculateOrderPoints(order);
        if (earnedPoints <= 0) {
            return;
        }

        Optional<UserTier> lockedOpt = findOrInitializeLockedUserTier(order.getUser());
        if (lockedOpt.isEmpty()) {
            return;
        }

        UserTier userTier = lockedOpt.get();
        int balanceBefore = userTier.getPoints() == null ? 0 : userTier.getPoints();
        int balanceAfter = balanceBefore + earnedPoints;
        String tierBefore = userTier.getTier() != null ? userTier.getTier().getTierName() : null;

        Tier newTier = resolveTierForPoints(balanceAfter).orElse(userTier.getTier());
        String tierAfter = newTier != null ? newTier.getTierName() : tierBefore;

        userTier.setPoints(balanceAfter);
        if (newTier != null) {
            userTier.setTier(newTier);
        }
        userTierRepository.save(userTier);

        PointTransaction tx = PointTransaction.builder()
                .user(order.getUser())
                .order(order)
                .type(PointTransactionType.EARN)
                .pointsDelta(earnedPoints)
                .balanceBefore(balanceBefore)
                .balanceAfter(balanceAfter)
                .tierBefore(tierBefore)
                .tierAfter(tierAfter)
                .note("Tích điểm thanh toán đơn hàng " + order.getOrderCode())
                .build();
        pointTransactionRepository.save(tx);
    }

    @Override
    @Transactional
    public void revokePointsForOrder(Order order, RefundRequest refundRequest) {
        if (order == null || order.getId() == null || order.getUser() == null) {
            return;
        }

        if (pointTransactionRepository.existsByOrder_IdAndType(order.getId(), PointTransactionType.REVOKE)) {
            return;
        }

        Optional<PointTransaction> earnTxOpt =
                pointTransactionRepository.findByOrder_IdAndType(order.getId(), PointTransactionType.EARN);
        if (earnTxOpt.isEmpty() || earnTxOpt.get().getPointsDelta() == null
                || earnTxOpt.get().getPointsDelta() <= 0) {
            return;
        }

        Optional<UserTier> lockedOpt = userTierRepository.findByUserIdForUpdate(order.getUser().getId());
        if (lockedOpt.isEmpty()) {
            return;
        }

        UserTier userTier = lockedOpt.get();
        int pointsToRevoke = earnTxOpt.get().getPointsDelta();
        int balanceBefore = userTier.getPoints() == null ? 0 : userTier.getPoints();
        int balanceAfter = Math.max(0, balanceBefore - pointsToRevoke);
        String tierBefore = userTier.getTier() != null ? userTier.getTier().getTierName() : null;

        Tier newTier = resolveTierForPoints(balanceAfter).orElse(userTier.getTier());
        String tierAfter = newTier != null ? newTier.getTierName() : tierBefore;

        userTier.setPoints(balanceAfter);
        if (newTier != null) {
            userTier.setTier(newTier);
        }
        userTierRepository.save(userTier);

        String note = refundRequest != null && refundRequest.getTicketCode() != null
                ? "Thu hồi điểm do hoàn tiền đơn hàng " + order.getOrderCode() + " (Phiếu " + refundRequest.getTicketCode() + ")"
                : "Thu hồi điểm do hoàn tiền đơn hàng " + order.getOrderCode();

        PointTransaction tx = PointTransaction.builder()
                .user(order.getUser())
                .order(order)
                .refundRequest(refundRequest)
                .type(PointTransactionType.REVOKE)
                .pointsDelta(-pointsToRevoke)
                .balanceBefore(balanceBefore)
                .balanceAfter(balanceAfter)
                .tierBefore(tierBefore)
                .tierAfter(tierAfter)
                .note(note)
                .build();
        pointTransactionRepository.save(tx);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PointTransactionResponse> getPointHistoryByUserId(String userId) {
        return pointTransactionRepository.findAllByUser_IdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    private Optional<UserTier> findOrInitializeLockedUserTier(User user) {
        Optional<UserTier> locked = userTierRepository.findByUserIdForUpdate(user.getId());
        if (locked.isPresent()) {
            return locked;
        }

        Optional<UserTier> initialized = ensureUserTierInitialized(user);
        if (initialized.isEmpty()) {
            return Optional.empty();
        }
        return userTierRepository.findByUserIdForUpdate(user.getId()).or(() -> initialized);
    }

    private PointTransactionResponse toResponse(PointTransaction tx) {
        return PointTransactionResponse.builder()
                .id(tx.getId())
                .orderId(tx.getOrder() != null ? tx.getOrder().getId() : null)
                .orderCode(tx.getOrder() != null ? tx.getOrder().getOrderCode() : null)
                .refundRequestId(tx.getRefundRequest() != null ? tx.getRefundRequest().getId() : null)
                .refundTicketCode(tx.getRefundRequest() != null ? tx.getRefundRequest().getTicketCode() : null)
                .type(tx.getType())
                .pointsDelta(tx.getPointsDelta())
                .balanceBefore(tx.getBalanceBefore())
                .balanceAfter(tx.getBalanceAfter())
                .tierBefore(tx.getTierBefore())
                .tierAfter(tx.getTierAfter())
                .note(tx.getNote())
                .createdAt(tx.getCreatedAt())
                .build();
    }
}
