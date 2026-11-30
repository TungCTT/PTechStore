package com.ptechstore.backend_service.scheduler;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import com.ptechstore.backend_service.service.product.ProductSearchService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Component
@RequiredArgsConstructor
@Slf4j
public class ElasticsearchSyncScheduler {

    private static final String INDEX_NAME = "products";
    private static final String LOCK_KEY = "cron_lock:es_sync_products";
    private static final Duration LOCK_TTL = Duration.ofSeconds(60);

    private final ElasticsearchClient elasticsearchClient;
    private final ProductSearchService productSearchService;
    private final StringRedisTemplate stringRedisTemplate;

    @EventListener(ApplicationReadyEvent.class)
    public void syncOnStartupIfEmpty() {
        try {
            boolean exists = elasticsearchClient.indices().exists(e -> e.index(INDEX_NAME)).value();
            long docCount = exists
                    ? elasticsearchClient.count(c -> c.index(INDEX_NAME)).count()
                    : 0L;

            if (!exists || docCount == 0L) {
                long indexed = productSearchService.reindexAll();
                log.info("[ES AutoSync] Index '{}' was empty on startup -> auto-indexed {} active product(s)",
                        INDEX_NAME, indexed);
            } else {
                log.info("[ES AutoSync] Index '{}' already has {} document(s) on startup -> skip reindex",
                        INDEX_NAME, docCount);
            }
        } catch (Exception ex) {
            log.warn("[ES AutoSync] Skipped startup sync (Elasticsearch unavailable): {}", ex.getMessage());
        }
    }

    @Scheduled(cron = "${app.cron.es-sync-products:0 10 0 * * *}", zone = "Asia/Ho_Chi_Minh")
    public void reconcileElasticsearchDaily() {
        if (!acquireLock()) {
            log.debug("[CronJob] Skip reconcileElasticsearchDaily - another instance holds the lock");
            return;
        }

        try {
            long indexed = productSearchService.reindexAll();
            log.info("[CronJob] Reconciled {} active product(s) into Elasticsearch index '{}'", indexed, INDEX_NAME);
        } catch (Exception ex) {
            log.error("[CronJob] Failed to reconcile Elasticsearch index '{}': {}", INDEX_NAME, ex.getMessage(), ex);
        }
    }

    private boolean acquireLock() {
        try {
            Boolean acquired = stringRedisTemplate.opsForValue().setIfAbsent(LOCK_KEY, "locked", LOCK_TTL);
            return Boolean.TRUE.equals(acquired);
        } catch (Exception ex) {
            log.warn("[CronJob] Redis lock unavailable ({}), proceeding with ES reconciliation", ex.getMessage());
            return true;
        }
    }
}
