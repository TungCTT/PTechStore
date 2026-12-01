package com.ptechstore.backend_service.producer;

import com.ptechstore.backend_service.configuration.MQConfig;
import com.ptechstore.backend_service.dto.custom.ProductEsSyncMessage;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StringUtils;

import java.util.Date;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ProductEsSyncProducer {
    public static final String ACTION_UPSERT = "UPSERT";
    public static final String ACTION_DELETE = "DELETE";

    RabbitTemplate rabbitTemplate;

    public void publishUpsert(String productId) {
        if (!StringUtils.hasText(productId)) {
            return;
        }
        publishAfterCommit(ProductEsSyncMessage.builder()
                .messageId(UUID.randomUUID().toString())
                .action(ACTION_UPSERT)
                .productId(productId)
                .createdAt(new Date())
                .build());
    }

    public void publishDelete(String productId) {
        if (!StringUtils.hasText(productId)) {
            return;
        }
        publishAfterCommit(ProductEsSyncMessage.builder()
                .messageId(UUID.randomUUID().toString())
                .action(ACTION_DELETE)
                .productId(productId)
                .createdAt(new Date())
                .build());
    }

    private void publishAfterCommit(ProductEsSyncMessage message) {
        if (TransactionSynchronizationManager.isSynchronizationActive()
                && TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    sendNow(message);
                }
            });
            return;
        }
        sendNow(message);
    }

    private void sendNow(ProductEsSyncMessage message) {
        try {
            rabbitTemplate.convertAndSend(MQConfig.EXCHANGE, MQConfig.PRODUCT_ES_SYNC_ROUTING_KEY, message);
            log.info("📤 [RabbitMQ Producer] Published ES {} event for productId={}",
                    message.getAction(), message.getProductId());
        } catch (Exception ex) {
            log.warn("Failed to publish ES sync event for productId={}: {}",
                    message.getProductId(), ex.getMessage());
        }
    }
}
