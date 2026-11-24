package com.ptechstore.backend_service.scheduler;

import com.ptechstore.backend_service.configuration.CacheConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
@RequiredArgsConstructor
@Slf4j
public class PromotionCacheScheduler {

    private static final String LOCK_KEY = "cron_lock:evict_products_cache";
    private static final Duration LOCK_TTL = Duration.ofSeconds(30);

    private final CacheManager cacheManager;
    private final StringRedisTemplate stringRedisTemplate;

    @Scheduled(cron = "${app.cron.evict-products-cache:0 1 0 * * *}", zone = "Asia/Ho_Chi_Minh")
    public void evictProductsCacheForPromotion() {
        if (!acquireLock()) {
            log.debug("[CronJob] Skip evictProductsCacheForPromotion - another instance holds the lock");
            return;
        }

        try {
            Cache productsCache = cacheManager.getCache(CacheConfig.PRODUCTS);
            if (productsCache != null) {
                productsCache.clear();
                log.info("[CronJob] Cleared '{}' cache on Redis for daily promotion refresh", CacheConfig.PRODUCTS);
            } else {
                log.warn("[CronJob] Cache '{}' not found in CacheManager", CacheConfig.PRODUCTS);
            }
        } catch (Exception ex) {
            log.error("[CronJob] Failed to clear '{}' cache on Redis: {}", CacheConfig.PRODUCTS, ex.getMessage(), ex);
        }
    }

    private boolean acquireLock() {
        try {
            Boolean acquired = stringRedisTemplate.opsForValue().setIfAbsent(LOCK_KEY, "locked", LOCK_TTL);
            return Boolean.TRUE.equals(acquired);
        } catch (Exception ex) {
            log.warn("[CronJob] Redis lock unavailable ({}), proceeding with cache eviction", ex.getMessage());
            return true;
        }
    }
}
