package com.ptechstore.backend_service.producer;

import com.ptechstore.backend_service.configuration.MQConfig;
import com.ptechstore.backend_service.consumer.EmailConsumer;
import com.ptechstore.backend_service.consumer.ProductEsSyncConsumer;
import com.ptechstore.backend_service.dto.custom.EmailMessage;
import com.ptechstore.backend_service.dto.custom.ProductEsSyncMessage;
import com.ptechstore.backend_service.service.mail.IEmailService;
import com.ptechstore.backend_service.service.product.ProductSearchService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.amqp.rabbit.core.RabbitTemplate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MessagingFlowTest {

    @Mock RabbitTemplate rabbitTemplate;
    @Mock ProductSearchService productSearchService;
    @Mock IEmailService emailService;

    @InjectMocks ProductEsSyncProducer esSyncProducer;
    @InjectMocks ProductEsSyncConsumer esSyncConsumer;
    @InjectMocks EmailProducer emailProducer;
    @InjectMocks EmailConsumer emailConsumer;

    @Test
    void productEsSyncProducer_publishesUpsertDeleteAndHandlesGuardsAndErrors() {
        esSyncProducer.publishUpsert("   ");
        esSyncProducer.publishDelete(null);
        verifyNoInteractions(rabbitTemplate);

        esSyncProducer.publishUpsert("prod-1");
        esSyncProducer.publishDelete("prod-2");

        ArgumentCaptor<ProductEsSyncMessage> captor = ArgumentCaptor.forClass(ProductEsSyncMessage.class);
        verify(rabbitTemplate, times(2))
                .convertAndSend(eq(MQConfig.EXCHANGE), eq(MQConfig.PRODUCT_ES_SYNC_ROUTING_KEY), captor.capture());

        assertEquals(ProductEsSyncProducer.ACTION_UPSERT, captor.getAllValues().get(0).getAction());
        assertEquals("prod-1", captor.getAllValues().get(0).getProductId());
        assertEquals(ProductEsSyncProducer.ACTION_DELETE, captor.getAllValues().get(1).getAction());
        assertEquals("prod-2", captor.getAllValues().get(1).getProductId());

        // RabbitMQ failure is swallowed gracefully
        doThrow(new RuntimeException("broker down"))
                .when(rabbitTemplate).convertAndSend(anyString(), anyString(), any(Object.class));
        assertDoesNotThrow(() -> esSyncProducer.publishUpsert("prod-3"));
    }

    @Test
    void productEsSyncConsumer_handlesUpsertDeleteInvalidUnknownAndRethrows() {
        esSyncConsumer.handleProductEsSync(null);
        esSyncConsumer.handleProductEsSync(ProductEsSyncMessage.builder().action(null).productId("p-1").build());
        esSyncConsumer.handleProductEsSync(ProductEsSyncMessage.builder().action("UNKNOWN").productId("p-1").build());
        verifyNoInteractions(productSearchService);

        esSyncConsumer.handleProductEsSync(ProductEsSyncMessage.builder()
                .action(ProductEsSyncProducer.ACTION_UPSERT).productId("p-1").build());
        verify(productSearchService).syncProductById("p-1");

        esSyncConsumer.handleProductEsSync(ProductEsSyncMessage.builder()
                .action(ProductEsSyncProducer.ACTION_DELETE).productId("p-2").build());
        verify(productSearchService).deleteProductFromEs("p-2");

        doThrow(new RuntimeException("ES unavailable")).when(productSearchService).syncProductById("p-err");
        assertThrows(RuntimeException.class, () -> esSyncConsumer.handleProductEsSync(
                ProductEsSyncMessage.builder().action(ProductEsSyncProducer.ACTION_UPSERT).productId("p-err").build()));
    }

    @Test
    void emailProducer_welcomeAndNullGuardsAndErrorHandling() {
        emailProducer.sendOrderCreatedEmailEvent(null, null);
        emailProducer.sendOrderPaidEmailEvent(null, "TXN");
        verifyNoInteractions(rabbitTemplate);

        emailProducer.sendWelcomeEmailEvent("new@ptech.vn", "New User");
        ArgumentCaptor<EmailMessage> captor = ArgumentCaptor.forClass(EmailMessage.class);
        verify(rabbitTemplate).convertAndSend(eq(MQConfig.EXCHANGE), eq(MQConfig.EMAIL_ROUTING_KEY), captor.capture());
        assertEquals(EmailProducer.TYPE_WELCOME_REGISTER, captor.getValue().getEmailType());
        assertEquals("new@ptech.vn", captor.getValue().getRecipientEmail());

        doThrow(new RuntimeException("MQ error"))
                .when(rabbitTemplate).convertAndSend(anyString(), anyString(), any(Object.class));
        assertDoesNotThrow(() -> emailProducer.sendWelcomeEmailEvent("err@ptech.vn", "Err"));
    }

    @Test
    void emailConsumer_handlesWelcomeInvalidUnknownAndRethrowsOnError() {
        emailConsumer.handleEmailMessage(null);
        emailConsumer.handleEmailMessage(EmailMessage.builder().emailType(null).build());
        emailConsumer.handleEmailMessage(EmailMessage.builder().emailType("UNKNOWN_TYPE").build());
        verifyNoInteractions(emailService);

        EmailMessage welcome = EmailMessage.builder()
                .messageId("m-1").emailType(EmailProducer.TYPE_WELCOME_REGISTER).recipientEmail("a@ptech.vn").build();
        emailConsumer.handleEmailMessage(welcome);
        verify(emailService).sendWelcomeEmail(welcome);

        EmailMessage otpMsg = EmailMessage.builder()
                .messageId("m-2").emailType(EmailProducer.TYPE_FORGOT_PASSWORD_OTP).recipientEmail("a@ptech.vn").build();
        emailConsumer.handleEmailMessage(otpMsg);
        verify(emailService).sendForgotPasswordOtpEmail(otpMsg);

        doThrow(new RuntimeException("SMTP down")).when(emailService).sendWelcomeEmail(welcome);
        assertThrows(RuntimeException.class, () -> emailConsumer.handleEmailMessage(welcome));
    }
}
