package com.ptechstore.backend_service.consumer;

import com.ptechstore.backend_service.configuration.MQConfig;
import com.ptechstore.backend_service.dto.custom.ProductEsSyncMessage;
import com.ptechstore.backend_service.producer.ProductEsSyncProducer;
import com.ptechstore.backend_service.service.product.ProductSearchService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ProductEsSyncConsumer {
    ProductSearchService productSearchService;

    @RabbitListener(queues = MQConfig.PRODUCT_ES_SYNC_QUEUE)
    public void handleProductEsSync(ProductEsSyncMessage message) {
        if (message == null || message.getAction() == null || message.getProductId() == null) {
            log.warn("Received invalid ES sync message: {}", message);
            return;
        }

        try {
            log.info("📥 [RabbitMQ Consumer] Syncing ES: action={}, productId={}",
                    message.getAction(), message.getProductId());

            switch (message.getAction()) {
                case ProductEsSyncProducer.ACTION_UPSERT ->
                        productSearchService.syncProductById(message.getProductId());
                case ProductEsSyncProducer.ACTION_DELETE ->
                        productSearchService.deleteProductFromEs(message.getProductId());
                default -> log.warn("Unknown ES sync action: {}", message.getAction());
            }
        } catch (Exception ex) {
            log.error("Failed to sync ES for productId={} (will retry / route to DLQ): {}",
                    message.getProductId(), ex.getMessage(), ex);
            throw ex;
        }
    }
}
