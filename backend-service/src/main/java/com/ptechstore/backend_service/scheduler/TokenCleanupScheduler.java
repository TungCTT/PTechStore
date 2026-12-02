package com.ptechstore.backend_service.scheduler;

import com.ptechstore.backend_service.repository.InvalidatedTokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Date;

@Component
@RequiredArgsConstructor
@Slf4j
public class TokenCleanupScheduler {

    private static final String LOCK_KEY = "cron_lock:cleanup_expired_tokens";
    private static final Duration LOCK_TTL = Duration.ofSeconds(30);

    private final InvalidatedTokenRepository invalidatedTokenRepository;
    private final StringRedisTemplate stringRedisTemplate;

    @Value("${jwt.refreshable-duration:36000}")
    private long refreshableDurationSeconds;

    @Scheduled(cron = "${app.cron.cleanup-expired-tokens:0 0 2 * * *}", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public void cleanupExpiredTokens() {
        if (!acquireLock()) {
            log.debug("[CronJob] Skip cleanupExpiredTokens - another instance holds the lock");
            return;
        }

        try {
            // Chỉ xóa token khi đã hết cả thời hạn refreshable-duration để tránh replay qua /auth/refresh
            Date cutoff = Date.from(Instant.now().minusSeconds(refreshableDurationSeconds));
            int deletedCount = invalidatedTokenRepository.deleteExpiredTokens(cutoff);
            log.info("[CronJob] Deleted {} expired invalidated token(s) (expiryTime < {})", deletedCount, cutoff);
        } catch (Exception ex) {
            log.error("[CronJob] Failed to cleanup expired invalidated tokens: {}", ex.getMessage(), ex);
        }
    }

    private boolean acquireLock() {
        try {
            Boolean acquired = stringRedisTemplate.opsForValue().setIfAbsent(LOCK_KEY, "locked", LOCK_TTL);
            return Boolean.TRUE.equals(acquired);
        } catch (Exception ex) {
            log.warn("[CronJob] Redis lock unavailable ({}), proceeding with token cleanup", ex.getMessage());
            return true;
        }
    }
}
