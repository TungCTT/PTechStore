package com.ptechstore.backend_service.producer;

import com.ptechstore.backend_service.configuration.MQConfig;
import com.ptechstore.backend_service.dto.custom.EmailMessage;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import java.util.Date;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class EmailProducer {
    RabbitTemplate rabbitTemplate;

    public void sendWelcomeEmailEvent(String recipientEmail, String fullName) {
        EmailMessage message = EmailMessage.builder()
                .messageId(UUID.randomUUID().toString())
                .emailType("WELCOME_REGISTER")
                .recipientEmail(recipientEmail)
                .fullName(fullName)
                .subject("Chào mừng bạn đến với PTechStore!")
                .createdAt(new Date())
                .build();

        try {
            rabbitTemplate.convertAndSend(MQConfig.EXCHANGE, MQConfig.EMAIL_ROUTING_KEY, message);
            log.info("📤 [RabbitMQ Producer] Published WELCOME_REGISTER event to '{}' for {}",
                    MQConfig.EMAIL_QUEUE, recipientEmail);
        } catch (Exception e) {
            log.error("❌ [RabbitMQ Producer] Failed to publish email event for {}", recipientEmail, e);
        }
    }
}
