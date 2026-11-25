package com.ptechstore.backend_service.scheduler;

import com.ptechstore.backend_service.service.order.IOrderService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
@RequiredArgsConstructor
@Slf4j
public class UnpaidVnpayOrderScheduler {

    private static final String LOCK_KEY = "cron_lock:cancel_unpaid_vnpay_orders";
    private static final Duration LOCK_TTL = Duration.ofSeconds(30);

    private final IOrderService orderService;
    private final StringRedisTemplate stringRedisTemplate;

    @Value("${app.order.vnpay-expire-minutes:15}")
    private int vnpayExpireMinutes;

    @Scheduled(cron = "${app.cron.cancel-unpaid-vnpay-orders:0 */5 * * * *}", zone = "Asia/Ho_Chi_Minh")
    public void cancelExpiredUnpaidVnpayOrders() {
        if (!acquireLock()) {
            log.debug("[CronJob] Skip cancelExpiredUnpaidVnpayOrders - another instance holds the lock");
            return;
        }

        try {
            int cancelledCount = orderService.cancelExpiredUnpaidVnpayOrders(vnpayExpireMinutes);
            if (cancelledCount > 0) {
                log.info("[CronJob] Auto-cancelled {} expired unpaid VNPay order(s) (older than {} minutes) and restored stock",
                        cancelledCount, vnpayExpireMinutes);
            } else {
                log.debug("[CronJob] No expired unpaid VNPay orders found (threshold: {} minutes)", vnpayExpireMinutes);
            }
        } catch (Exception ex) {
            log.error("[CronJob] Failed to cancel expired unpaid VNPay orders: {}", ex.getMessage(), ex);
        }
    }

    private boolean acquireLock() {
        try {
            Boolean acquired = stringRedisTemplate.opsForValue().setIfAbsent(LOCK_KEY, "locked", LOCK_TTL);
            return Boolean.TRUE.equals(acquired);
        } catch (Exception ex) {
            log.warn("[CronJob] Redis lock unavailable ({}), proceeding with unpaid VNPay order cleanup", ex.getMessage());
            return true;
        }
    }
}
