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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VoucherServiceTest {

    @Mock
    private VoucherRepository voucherRepository;
    @Mock
    private VoucherUsageRepository voucherUsageRepository;
    @Mock
    private UserVoucherRepository userVoucherRepository;
    @Mock
    private UserRepository userRepository;

    private VoucherService voucherService;

    @BeforeEach
    void setUp() {
        voucherService = new VoucherService(
                voucherRepository,
                voucherUsageRepository,
                userVoucherRepository,
                userRepository
        );
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("customer@ptechstore.com", null, List.of())
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private User buildUser() {
        User u = new User();
        u.setId("user-1");
        u.setEmail("customer@ptechstore.com");
        return u;
    }

    private Voucher buildActiveVoucher(DiscountType type, String value) {
        Voucher voucher = new Voucher();
        voucher.setId("v-1");
        voucher.setCode("SAVE10");
        voucher.setType(type);
        voucher.setValue(new BigDecimal(value));
        voucher.setMinOrderValue(new BigDecimal("1000000"));
        voucher.setMaxDiscount(new BigDecimal("500000"));
        voucher.setUsageLimit(100);
        voucher.setStartDate(LocalDate.now().minusDays(1));
        voucher.setEndDate(LocalDate.now().plusDays(10));
        voucher.setIsActive(true);
        return voucher;
    }

    private VoucherRequest buildValidRequest(String code) {
        return VoucherRequest.builder()
                .code(code)
                .type(DiscountType.PERCENTAGE)
                .value(new BigDecimal("15"))
                .minOrderValue(new BigDecimal("500000"))
                .maxDiscount(new BigDecimal("300000"))
                .usageLimit(50)
                .startDate(LocalDate.now())
                .endDate(LocalDate.now().plusDays(30))
                .isActive(true)
                .build();
    }

    @Test
    void create_withValidRequest_normalizesCodeAndSaves() {
        VoucherRequest req = buildValidRequest("  sale15  ");
        when(voucherRepository.existsByCodeIgnoreCase("SALE15")).thenReturn(false);
        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> {
            Voucher v = inv.getArgument(0);
            v.setId("v-new");
            return v;
        });
        when(voucherUsageRepository.countByVoucher_Id("v-new")).thenReturn(0L);

        VoucherResponse res = voucherService.create(req);

        assertEquals("SALE15", res.getCode());
        assertTrue(res.isValid());
    }

    @Test
    void create_whenDuplicateCode_throwsVoucherExisted() {
        VoucherRequest req = buildValidRequest("SAVE10");
        when(voucherRepository.existsByCodeIgnoreCase("SAVE10")).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> voucherService.create(req));
        assertEquals(ErrorCode.VOUCHER_EXISTED, ex.getErrorCode());
    }

    @Test
    void create_whenInvalidDateRangeOrValue_throwsExceptions() {
        VoucherRequest badDate = buildValidRequest("BADDATE");
        badDate.setEndDate(LocalDate.now().minusDays(1));
        assertEquals(ErrorCode.INVALID_DATE_RANGE,
                assertThrows(AppException.class, () -> voucherService.create(badDate)).getErrorCode());

        VoucherRequest badPct = buildValidRequest("BADPCT");
        badPct.setValue(new BigDecimal("120"));
        assertEquals(ErrorCode.INVALID_DISCOUNT_VALUE,
                assertThrows(AppException.class, () -> voucherService.create(badPct)).getErrorCode());
    }

    @Test
    void update_updatesVoucherFields() {
        Voucher existing = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        VoucherRequest req = buildValidRequest("SAVE20");
        when(voucherRepository.findById("v-1")).thenReturn(Optional.of(existing));
        when(voucherRepository.existsByCodeIgnoreCaseAndIdNot("SAVE20", "v-1")).thenReturn(false);
        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> inv.getArgument(0));
        when(voucherUsageRepository.countByVoucher_Id("v-1")).thenReturn(2L);

        VoucherResponse res = voucherService.update("v-1", req);

        assertEquals("SAVE20", res.getCode());
        assertEquals(2L, res.getUsedCount());
    }

    @Test
    void delete_whenUnused_deletesUserVouchersAndVoucher() {
        Voucher existing = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        when(voucherRepository.findById("v-1")).thenReturn(Optional.of(existing));
        when(voucherUsageRepository.existsByVoucher_Id("v-1")).thenReturn(false);

        voucherService.delete("v-1");

        verify(userVoucherRepository).deleteAllByVoucher_Id("v-1");
        verify(voucherRepository).deleteById("v-1");
    }

    @Test
    void delete_whenAlreadyUsedInOrders_throwsVoucherInUse() {
        Voucher existing = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        when(voucherRepository.findById("v-1")).thenReturn(Optional.of(existing));
        when(voucherUsageRepository.existsByVoucher_Id("v-1")).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> voucherService.delete("v-1"));
        assertEquals(ErrorCode.VOUCHER_IN_USE, ex.getErrorCode());
    }

    @Test
    void collectVoucher_andGetMyVouchers_workForValidVoucher() {
        User user = buildUser();
        Voucher voucher = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(voucherRepository.findByCodeIgnoreCase("SAVE10")).thenReturn(Optional.of(voucher));
        when(voucherUsageRepository.countByVoucher_Id("v-1")).thenReturn(3L);
        when(userVoucherRepository.existsByUser_IdAndVoucher_Id("user-1", "v-1")).thenReturn(false);

        VoucherResponse collected = voucherService.collectVoucher("SAVE10");
        assertEquals("SAVE10", collected.getCode());
        verify(userVoucherRepository).save(any(UserVoucher.class));

        when(userVoucherRepository.findAllByUser_IdOrderByCollectedAtDesc("user-1"))
                .thenReturn(List.of(UserVoucher.builder().user(user).voucher(voucher).build()));
        List<VoucherResponse> myVouchers = voucherService.getMyVouchers();
        assertEquals(1, myVouchers.size());
    }

    @Test
    void getAll_getAvailable_getById_getByCode_previewDiscount() {
        User user = buildUser();
        Voucher active = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        Voucher inactive = buildActiveVoucher(DiscountType.FIXED, "50000");
        inactive.setId("v-2");
        inactive.setIsActive(false);

        when(voucherRepository.findAll()).thenReturn(List.of(active, inactive));
        when(voucherUsageRepository.countByVoucher_Id("v-1")).thenReturn(1L);
        when(voucherUsageRepository.countByVoucher_Id("v-2")).thenReturn(0L);
        assertEquals(2, voucherService.getAll().size());
        assertEquals(1, voucherService.getAvailableVouchers().size());

        when(voucherRepository.findById("v-1")).thenReturn(Optional.of(active));
        assertEquals("SAVE10", voucherService.getById("v-1").getCode());

        when(voucherRepository.findByCodeIgnoreCase("SAVE10")).thenReturn(Optional.of(active));
        assertEquals("SAVE10", voucherService.getByCode("SAVE10").getCode());

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(voucherUsageRepository.existsByVoucher_IdAndOrder_User_Id("v-1", "user-1")).thenReturn(false);
        VoucherApplyResponse preview = voucherService.previewDiscount("SAVE10", new BigDecimal("2000000"));
        assertEquals(0, new BigDecimal("200000").compareTo(preview.getDiscountAmount()));
        assertEquals(0, new BigDecimal("1800000").compareTo(preview.getFinalSubtotal()));
    }

    @Test
    void calculateVoucherDiscount_percentageCappedAtMaxDiscount() {
        Voucher voucher = buildActiveVoucher(DiscountType.PERCENTAGE, "10");

        BigDecimal discount = voucherService.calculateVoucherDiscount(voucher, new BigDecimal("10000000"));

        assertEquals(0, new BigDecimal("500000").compareTo(discount));
    }

    @Test
    void calculateVoucherDiscount_fixedNeverExceedsSubtotal() {
        Voucher voucher = buildActiveVoucher(DiscountType.FIXED, "500000");

        BigDecimal discount = voucherService.calculateVoucherDiscount(voucher, new BigDecimal("300000"));

        assertEquals(0, new BigDecimal("300000").compareTo(discount));
    }

    @Test
    void calculateAndValidateForUser_rejectsInvalidStates() {
        Voucher inactive = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        inactive.setIsActive(false);
        assertEquals(ErrorCode.VOUCHER_INACTIVE,
                assertThrows(AppException.class, () ->
                        voucherService.calculateAndValidateForUser(inactive, "user-1", new BigDecimal("2000000"))).getErrorCode());

        Voucher expired = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        expired.setEndDate(LocalDate.now().minusDays(1));
        assertEquals(ErrorCode.VOUCHER_EXPIRED_OR_NOT_STARTED,
                assertThrows(AppException.class, () ->
                        voucherService.calculateAndValidateForUser(expired, "user-1", new BigDecimal("2000000"))).getErrorCode());

        Voucher limitReached = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        limitReached.setUsageLimit(50);
        when(voucherUsageRepository.countByVoucher_Id("v-1")).thenReturn(50L);
        assertEquals(ErrorCode.VOUCHER_USAGE_LIMIT_EXCEEDED,
                assertThrows(AppException.class, () ->
                        voucherService.calculateAndValidateForUser(limitReached, "user-1", new BigDecimal("2000000"))).getErrorCode());

        Voucher alreadyUsed = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        when(voucherUsageRepository.countByVoucher_Id("v-1")).thenReturn(5L);
        when(voucherUsageRepository.existsByVoucher_IdAndOrder_User_Id("v-1", "user-1")).thenReturn(true);
        assertEquals(ErrorCode.VOUCHER_ALREADY_USED_BY_USER,
                assertThrows(AppException.class, () ->
                        voucherService.calculateAndValidateForUser(alreadyUsed, "user-1", new BigDecimal("2000000"))).getErrorCode());

        Voucher minNotMet = buildActiveVoucher(DiscountType.PERCENTAGE, "10");
        when(voucherUsageRepository.existsByVoucher_IdAndOrder_User_Id("v-1", "user-1")).thenReturn(false);
        assertEquals(ErrorCode.VOUCHER_MIN_ORDER_NOT_MET,
                assertThrows(AppException.class, () ->
                        voucherService.calculateAndValidateForUser(minNotMet, "user-1", new BigDecimal("500000"))).getErrorCode());
    }
}
