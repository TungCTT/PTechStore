package com.ptechstore.backend_service.consumer;

import com.ptechstore.backend_service.configuration.MQConfig;
import com.ptechstore.backend_service.dto.custom.EmailMessage;
import com.ptechstore.backend_service.producer.EmailProducer;
import com.ptechstore.backend_service.service.mail.IEmailService;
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
public class EmailConsumer {
    IEmailService emailService;

    @RabbitListener(queues = MQConfig.EMAIL_QUEUE)
    public void handleEmailMessage(EmailMessage emailMessage) {
        if (emailMessage == null || emailMessage.getEmailType() == null) {
            log.warn("Received invalid email message: {}", emailMessage);
            return;
        }

        try {
            log.info("📥 [RabbitMQ Consumer] Received email message: id={}, type={}, recipient={}",
                    emailMessage.getMessageId(),
                    emailMessage.getEmailType(),
                    emailMessage.getRecipientEmail());

            switch (emailMessage.getEmailType()) {
                case EmailProducer.TYPE_WELCOME_REGISTER -> emailService.sendWelcomeEmail(emailMessage);
                case EmailProducer.TYPE_ORDER_CREATED -> emailService.sendOrderCreatedEmail(emailMessage);
                case EmailProducer.TYPE_ORDER_PAID -> emailService.sendOrderPaidEmail(emailMessage);
                case EmailProducer.TYPE_FORGOT_PASSWORD_OTP -> emailService.sendForgotPasswordOtpEmail(emailMessage);
                default -> log.warn("Unknown email type: {}", emailMessage.getEmailType());
            }
        } catch (Exception e) {
            log.error("Failed to process email message id={} for: {} (will retry / route to DLQ)",
                    emailMessage.getMessageId(), emailMessage.getRecipientEmail(), e);
            throw e;
        }
    }
}
