package com.ptechstore.backend_service.service.usertier;

import com.ptechstore.backend_service.common.type.PaymentStatus;
import com.ptechstore.backend_service.common.type.PointTransactionType;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.PointTransaction;
import com.ptechstore.backend_service.model.RefundRequest;
import com.ptechstore.backend_service.model.Tier;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.model.UserTier;
import com.ptechstore.backend_service.repository.PointTransactionRepository;
import com.ptechstore.backend_service.repository.TierRepository;
import com.ptechstore.backend_service.repository.UserTierRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LoyaltyPointServiceTest {

    @Mock
    private UserTierRepository userTierRepository;
    @Mock
    private TierRepository tierRepository;
    @Mock
    private PointTransactionRepository pointTransactionRepository;

    @InjectMocks
    private LoyaltyPointService loyaltyPointService;

    private Tier bronze;
    private Tier silver;
    private Tier gold;
    private User user;

    @BeforeEach
    void setUp() {
        bronze = new Tier();
        bronze.setId("tier-bronze");
        bronze.setTierName("Bronze");
        bronze.setMinPoints(0);
        bronze.setDiscountRate(BigDecimal.ZERO);

        silver = new Tier();
        silver.setId("tier-silver");
        silver.setTierName("Silver");
        silver.setMinPoints(500);
        silver.setDiscountRate(new BigDecimal("2"));

        gold = new Tier();
        gold.setId("tier-gold");
        gold.setTierName("Gold");
        gold.setMinPoints(2000);
        gold.setDiscountRate(new BigDecimal("5"));

        user = new User();
        user.setId("user-1");
        user.setEmail("customer@ptechstore.com");
        user.setFullName("Nguyen Van A");
    }

    private Order buildOrder(String id, String code, BigDecimal totalAmount, BigDecimal shippingFee, PaymentStatus paymentStatus) {
        Order order = new Order();
        order.setId(id);
        order.setOrderCode(code);
        order.setUser(user);
        order.setTotalAmount(totalAmount);
        order.setShippingFee(shippingFee);
        order.setPaymentStatus(paymentStatus);
        return order;
    }

    @Test
    void calculateOrderPoints_excludesShippingFeeAndFloors() {
        Order order = buildOrder("ord-1", "ORD-20261126-000001", new BigDecimal("25080000"), new BigDecimal("30000"), PaymentStatus.PAID);
        assertEquals(250, loyaltyPointService.calculateOrderPoints(order));
    }

    @Test
    void awardPointsForOrder_createsDefaultUserTierAndUpgradesTier() {
        Order order = buildOrder("ord-1", "ORD-20261126-000001", new BigDecimal("60030000"), new BigDecimal("30000"), PaymentStatus.PAID);

        when(pointTransactionRepository.existsByOrder_IdAndType("ord-1", PointTransactionType.EARN)).thenReturn(false);
        when(userTierRepository.findByUserIdForUpdate("user-1")).thenReturn(Optional.empty());
        when(userTierRepository.findByUser_Id("user-1")).thenReturn(Optional.empty());
        when(tierRepository.findFirstByMinPointsLessThanEqualOrderByMinPointsDesc(0)).thenReturn(Optional.of(bronze));
        when(tierRepository.findFirstByMinPointsLessThanEqualOrderByMinPointsDesc(600)).thenReturn(Optional.of(silver));
        when(userTierRepository.save(any(UserTier.class))).thenAnswer(inv -> inv.getArgument(0));
        when(pointTransactionRepository.save(any(PointTransaction.class))).thenAnswer(inv -> inv.getArgument(0));

        loyaltyPointService.awardPointsForOrder(order);

        ArgumentCaptor<UserTier> userTierCaptor = ArgumentCaptor.forClass(UserTier.class);
        verify(userTierRepository, atLeastOnce()).save(userTierCaptor.capture());
        UserTier finalUserTier = userTierCaptor.getValue();
        assertEquals(600, finalUserTier.getPoints());
        assertEquals("Silver", finalUserTier.getTier().getTierName());

        ArgumentCaptor<PointTransaction> txCaptor = ArgumentCaptor.forClass(PointTransaction.class);
        verify(pointTransactionRepository).save(txCaptor.capture());
        PointTransaction tx = txCaptor.getValue();
        assertEquals(PointTransactionType.EARN, tx.getType());
        assertEquals(600, tx.getPointsDelta());
        assertEquals(0, tx.getBalanceBefore());
        assertEquals(600, tx.getBalanceAfter());
        assertEquals("Bronze", tx.getTierBefore());
        assertEquals("Silver", tx.getTierAfter());
    }

    @Test
    void awardPointsForOrder_isIdempotentWhenAlreadyAwarded() {
        Order order = buildOrder("ord-1", "ORD-20261126-000001", new BigDecimal("60000000"), BigDecimal.ZERO, PaymentStatus.PAID);
        when(pointTransactionRepository.existsByOrder_IdAndType("ord-1", PointTransactionType.EARN)).thenReturn(true);

        loyaltyPointService.awardPointsForOrder(order);

        verify(userTierRepository, never()).save(any());
        verify(pointTransactionRepository, never()).save(any());
    }

    @Test
    void revokePointsForOrder_revokesExactEarnedPointsAndDowngradesTier() {
        Order order = buildOrder("ord-1", "ORD-20261126-000001", new BigDecimal("60000000"), BigDecimal.ZERO, PaymentStatus.REFUNDED);
        RefundRequest refundRequest = new RefundRequest();
        refundRequest.setId("ref-1");
        refundRequest.setTicketCode("REF-20261126-000001");

        UserTier userTier = new UserTier();
        userTier.setId("ut-1");
        userTier.setUser(user);
        userTier.setTier(silver);
        userTier.setPoints(600);

        PointTransaction earnTx = PointTransaction.builder()
                .id("tx-earn")
                .user(user)
                .order(order)
                .type(PointTransactionType.EARN)
                .pointsDelta(600)
                .build();

        when(pointTransactionRepository.existsByOrder_IdAndType("ord-1", PointTransactionType.REVOKE)).thenReturn(false);
        when(pointTransactionRepository.findByOrder_IdAndType("ord-1", PointTransactionType.EARN)).thenReturn(Optional.of(earnTx));
        when(userTierRepository.findByUserIdForUpdate("user-1")).thenReturn(Optional.of(userTier));
        when(tierRepository.findFirstByMinPointsLessThanEqualOrderByMinPointsDesc(0)).thenReturn(Optional.of(bronze));
        when(userTierRepository.save(any(UserTier.class))).thenAnswer(inv -> inv.getArgument(0));
        when(pointTransactionRepository.save(any(PointTransaction.class))).thenAnswer(inv -> inv.getArgument(0));

        loyaltyPointService.revokePointsForOrder(order, refundRequest);

        assertEquals(0, userTier.getPoints());
        assertEquals("Bronze", userTier.getTier().getTierName());

        ArgumentCaptor<PointTransaction> txCaptor = ArgumentCaptor.forClass(PointTransaction.class);
        verify(pointTransactionRepository).save(txCaptor.capture());
        PointTransaction revokeTx = txCaptor.getValue();
        assertEquals(PointTransactionType.REVOKE, revokeTx.getType());
        assertEquals(-600, revokeTx.getPointsDelta());
        assertEquals(600, revokeTx.getBalanceBefore());
        assertEquals(0, revokeTx.getBalanceAfter());
        assertEquals("Silver", revokeTx.getTierBefore());
        assertEquals("Bronze", revokeTx.getTierAfter());
        assertEquals(refundRequest, revokeTx.getRefundRequest());
    }

    @Test
    void revokePointsForOrder_isIdempotentAndFloorsAtZero() {
        Order order = buildOrder("ord-2", "ORD-20261126-000002", new BigDecimal("50000000"), BigDecimal.ZERO, PaymentStatus.REFUNDED);

        UserTier userTier = new UserTier();
        userTier.setId("ut-1");
        userTier.setUser(user);
        userTier.setTier(silver);
        userTier.setPoints(200);

        PointTransaction earnTx = PointTransaction.builder()
                .id("tx-earn-2")
                .user(user)
                .order(order)
                .type(PointTransactionType.EARN)
                .pointsDelta(500)
                .build();

        when(pointTransactionRepository.existsByOrder_IdAndType("ord-2", PointTransactionType.REVOKE)).thenReturn(false);
        when(pointTransactionRepository.findByOrder_IdAndType("ord-2", PointTransactionType.EARN)).thenReturn(Optional.of(earnTx));
        when(userTierRepository.findByUserIdForUpdate("user-1")).thenReturn(Optional.of(userTier));
        when(tierRepository.findFirstByMinPointsLessThanEqualOrderByMinPointsDesc(0)).thenReturn(Optional.of(bronze));

        loyaltyPointService.revokePointsForOrder(order, null);

        assertEquals(0, userTier.getPoints());
        assertEquals("Bronze", userTier.getTier().getTierName());

        // Second call when REVOKE already exists must be a no-op
        reset(userTierRepository);
        when(pointTransactionRepository.existsByOrder_IdAndType("ord-2", PointTransactionType.REVOKE)).thenReturn(true);
        loyaltyPointService.revokePointsForOrder(order, null);
        verify(userTierRepository, never()).save(any());
    }

    @Test
    void revokePointsForOrder_whenNeverEarned_doesNothing() {
        Order order = buildOrder("ord-3", "ORD-20261126-000003", new BigDecimal("10000000"), BigDecimal.ZERO, PaymentStatus.REFUNDED);

        when(pointTransactionRepository.existsByOrder_IdAndType("ord-3", PointTransactionType.REVOKE)).thenReturn(false);
        when(pointTransactionRepository.findByOrder_IdAndType("ord-3", PointTransactionType.EARN)).thenReturn(Optional.empty());

        loyaltyPointService.revokePointsForOrder(order, null);

        verify(userTierRepository, never()).findByUserIdForUpdate(any());
        verify(pointTransactionRepository, never()).save(any());
    }
}
