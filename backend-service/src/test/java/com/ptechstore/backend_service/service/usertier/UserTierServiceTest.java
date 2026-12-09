package com.ptechstore.backend_service.service.usertier;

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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserTierServiceTest {

    @Mock UserTierRepository userTierRepository;
    @Mock UserRepository userRepository;
    @Mock TierRepository tierRepository;
    @Mock PointTransactionRepository pointTransactionRepository;
    @Mock ILoyaltyPointService loyaltyPointService;

    @InjectMocks UserTierService userTierService;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private Tier tier(String id, String name, int minPoints, String discount) {
        Tier t = new Tier();
        t.setId(id);
        t.setTierName(name);
        t.setMinPoints(minPoints);
        t.setDiscountRate(new BigDecimal(discount));
        return t;
    }

    private User user(String id, String email) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        u.setFullName("Nguyen Van A");
        return u;
    }

    @Test
    void createGetDelete_coverSuccessAndErrorBranches() {
        User u = user("u-1", "a@ptech.vn");
        Tier member = tier("t-1", "Member", 0, "0");
        Tier silver = tier("t-2", "Silver", 200, "2");

        UserTierCreationRequest req = UserTierCreationRequest.builder()
                .userId("u-1").tierId("t-1").points(50).build();

        when(userTierRepository.existsByUser_Id("u-1")).thenReturn(false);
        when(userRepository.findById("u-1")).thenReturn(Optional.of(u));
        when(tierRepository.findById("t-1")).thenReturn(Optional.of(member));
        when(tierRepository.findAllByOrderByMinPointsAsc()).thenReturn(List.of(member, silver));
        when(userTierRepository.save(any(UserTier.class))).thenAnswer(inv -> {
            UserTier ut = inv.getArgument(0);
            if (ut.getId() == null) ut.setId("ut-1");
            return ut;
        });

        UserTierResponse created = userTierService.create(req);
        assertEquals("ut-1", created.getId());
        assertEquals("Silver", created.getNextTierName());
        assertEquals(150, created.getPointsToNextTier());

        when(userTierRepository.existsByUser_Id("u-1")).thenReturn(true);
        assertEquals(ErrorCode.USER_TIER_EXISTED,
                assertThrows(AppException.class, () -> userTierService.create(req)).getErrorCode());

        UserTier stored = new UserTier();
        stored.setId("ut-1");
        stored.setUser(u);
        stored.setTier(member);
        stored.setPoints(50);

        when(userTierRepository.findAll()).thenReturn(List.of(stored));
        when(userTierRepository.findById("ut-1")).thenReturn(Optional.of(stored));
        when(userTierRepository.findByUser_Id("u-1")).thenReturn(Optional.of(stored));
        assertEquals(1, userTierService.getAll().size());
        assertEquals("ut-1", userTierService.getById("ut-1").getId());
        assertEquals("ut-1", userTierService.getByUserId("u-1").getId());

        when(userTierRepository.existsById("ut-1")).thenReturn(true);
        userTierService.delete("ut-1");
        verify(userTierRepository).deleteById("ut-1");

        when(userTierRepository.existsById("missing")).thenReturn(false);
        assertEquals(ErrorCode.USER_TIER_NOT_EXISTED,
                assertThrows(AppException.class, () -> userTierService.delete("missing")).getErrorCode());
    }

    @Test
    void getMyTierAndHistory_andUpdateAndAddPoints() {
        User u = user("u-1", "a@ptech.vn");
        Tier member = tier("t-1", "Member", 0, "0");
        Tier silver = tier("t-2", "Silver", 200, "2");

        UserTier stored = new UserTier();
        stored.setId("ut-1");
        stored.setUser(u);
        stored.setTier(member);
        stored.setPoints(100);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("a@ptech.vn", null, List.of()));
        when(userRepository.findByEmail("a@ptech.vn")).thenReturn(Optional.of(u));
        when(loyaltyPointService.ensureUserTierInitialized(u)).thenReturn(Optional.of(stored));
        when(tierRepository.findAllByOrderByMinPointsAsc()).thenReturn(List.of(member, silver));
        when(loyaltyPointService.getPointHistoryByUserId("u-1"))
                .thenReturn(List.of(PointTransactionResponse.builder().id("pt-1").pointsDelta(100).build()));

        assertEquals("Member", userTierService.getMyTier().getTierName());
        assertEquals(1, userTierService.getMyPointHistory().size());

        // Update with new points -> auto resolves tier & saves manual adjust transaction
        when(userTierRepository.findById("ut-1")).thenReturn(Optional.of(stored));
        when(loyaltyPointService.resolveTierForPoints(250)).thenReturn(Optional.of(silver));
        when(userTierRepository.save(stored)).thenReturn(stored);

        UserTierResponse updated = userTierService.update("ut-1",
                UserTierUpdateRequest.builder().points(250).build());
        assertEquals("Silver", updated.getTierName());
        assertEquals(0, updated.getPointsToNextTier());
        verify(pointTransactionRepository).save(any(PointTransaction.class));

        // Update explicit tierId
        when(tierRepository.findById("t-1")).thenReturn(Optional.of(member));
        UserTierResponse manualTier = userTierService.update("ut-1",
                UserTierUpdateRequest.builder().tierId("t-1").build());
        assertEquals("Member", manualTier.getTierName());

        // addPoints valid & invalid
        assertEquals(ErrorCode.INVALID_POINTS,
                assertThrows(AppException.class, () -> userTierService.addPoints("ut-1",
                        UserTierPointsRequest.builder().points(0).build())).getErrorCode());

        when(loyaltyPointService.resolveTierForPoints(300)).thenReturn(Optional.of(silver));
        UserTierResponse added = userTierService.addPoints("ut-1",
                UserTierPointsRequest.builder().points(50).build());
        assertEquals(300, added.getPoints());
        assertEquals("Silver", added.getTierName());
    }
}
