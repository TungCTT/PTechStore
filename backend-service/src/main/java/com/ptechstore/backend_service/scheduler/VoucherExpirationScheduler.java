package com.ptechstore.backend_service.scheduler;

import com.ptechstore.backend_service.repository.VoucherRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;

@Component
@RequiredArgsConstructor
@Slf4j
public class VoucherExpirationScheduler {

    private static final String LOCK_KEY = "cron_lock:deactivate_expired_vouchers";
    private static final Duration LOCK_TTL = Duration.ofSeconds(30);
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final VoucherRepository voucherRepository;
    private final StringRedisTemplate stringRedisTemplate;

    @Scheduled(cron = "${app.cron.deactivate-expired-vouchers:0 5 0 * * *}", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public void deactivateExpiredVouchers() {
        if (!acquireLock()) {
            log.debug("[CronJob] Skip deactivateExpiredVouchers - another instance holds the lock");
            return;
        }

        try {
            LocalDate today = LocalDate.now(VN_ZONE);
            int updatedCount = voucherRepository.deactivateExpiredVouchers(today);
            log.info("[CronJob] Deactivated {} expired voucher(s) (endDate < {})", updatedCount, today);
        } catch (Exception ex) {
            log.error("[CronJob] Failed to deactivate expired vouchers: {}", ex.getMessage(), ex);
        }
    }

    private boolean acquireLock() {
        try {
            Boolean acquired = stringRedisTemplate.opsForValue().setIfAbsent(LOCK_KEY, "locked", LOCK_TTL);
            return Boolean.TRUE.equals(acquired);
        } catch (Exception ex) {
            log.warn("[CronJob] Redis lock unavailable ({}), proceeding with voucher cleanup", ex.getMessage());
            return true;
        }
    }
}
