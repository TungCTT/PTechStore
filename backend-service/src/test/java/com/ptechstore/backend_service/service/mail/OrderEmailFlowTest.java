package com.ptechstore.backend_service.service.mail;

import com.ptechstore.backend_service.common.type.PaymentMethod;
import com.ptechstore.backend_service.configuration.MQConfig;
import com.ptechstore.backend_service.consumer.EmailConsumer;
import com.ptechstore.backend_service.dto.custom.EmailMessage;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.OrderItem;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.producer.EmailProducer;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderEmailFlowTest {

    @Mock
    private RabbitTemplate rabbitTemplate;
    @Mock
    private JavaMailSender mailSender;

    private Order buildSampleOrder() {
        User user = new User();
        user.setId("user-1");
        user.setEmail("customer@ptechstore.com");
        user.setFullName("Nguyen <script>alert(1)</script>");

        Order order = new Order();
        order.setId("order-1");
        order.setOrderCode("ORD-20261202-000001");
        order.setUser(user);
        order.setPaymentMethod(PaymentMethod.VNPAY);
        order.setRecipientName("Nguoi <b>Nhan</b>");
        order.setRecipientPhone("0912345678");
        order.setShippingAddress("123 Nguyen Trai, Ha Noi");
        order.setDiscountAmount(new BigDecimal("50000"));
        order.setShippingFee(BigDecimal.ZERO);
        order.setTotalAmount(new BigDecimal("1950000"));
        return order;
    }

    private List<OrderItem> buildSampleItems(Order order) {
        OrderItem item = new OrderItem();
        item.setId("item-1");
        item.setOrder(order);
        item.setItemName("Ban phim <Co> - SKU1");
        item.setQuantity(2);
        item.setUnitPrice(new BigDecimal("1000000"));
        item.setSubtotal(new BigDecimal("2000000"));
        return List.of(item);
    }

    @Test
    void producer_sendOrderCreatedEmailEvent_publishesPayloadToRabbitMq() {
        EmailProducer producer = new EmailProducer(rabbitTemplate);
        Order order = buildSampleOrder();
        List<OrderItem> items = buildSampleItems(order);

        producer.sendOrderCreatedEmailEvent(order, items);

        ArgumentCaptor<EmailMessage> captor = ArgumentCaptor.forClass(EmailMessage.class);
        verify(rabbitTemplate).convertAndSend(eq(MQConfig.EXCHANGE), eq(MQConfig.EMAIL_ROUTING_KEY), captor.capture());

        EmailMessage published = captor.getValue();
        assertEquals(EmailProducer.TYPE_ORDER_CREATED, published.getEmailType());
        assertEquals("customer@ptechstore.com", published.getRecipientEmail());
        assertTrue(published.getSubject().contains("ORD-20261202-000001"));
        assertNotNull(published.getPayload());
        assertEquals("ORD-20261202-000001", published.getPayload().get("orderCode"));
        assertEquals("1950000", published.getPayload().get("totalAmount"));
        assertInstanceOf(List.class, published.getPayload().get("items"));
        assertEquals(1, ((List<?>) published.getPayload().get("items")).size());
    }

    @Test
    void producer_sendOrderCreatedEmailEvent_whenMissingUserEmail_skipsPublish() {
        EmailProducer producer = new EmailProducer(rabbitTemplate);
        Order order = buildSampleOrder();
        order.getUser().setEmail(null);

        producer.sendOrderCreatedEmailEvent(order, List.of());

        verifyNoInteractions(rabbitTemplate);
    }

    @Test
    void producer_sendOrderPaidEmailEvent_publishesPayloadToRabbitMq() {
        EmailProducer producer = new EmailProducer(rabbitTemplate);
        Order order = buildSampleOrder();

        producer.sendOrderPaidEmailEvent(order, "12345678");

        ArgumentCaptor<EmailMessage> captor = ArgumentCaptor.forClass(EmailMessage.class);
        verify(rabbitTemplate).convertAndSend(eq(MQConfig.EXCHANGE), eq(MQConfig.EMAIL_ROUTING_KEY), captor.capture());

        EmailMessage published = captor.getValue();
        assertEquals(EmailProducer.TYPE_ORDER_PAID, published.getEmailType());
        assertEquals("customer@ptechstore.com", published.getRecipientEmail());
        assertTrue(published.getSubject().contains("ORD-20261202-000001"));
        assertEquals("12345678", published.getPayload().get("transactionCode"));
        assertEquals("1950000", published.getPayload().get("totalAmount"));
    }

    @Test
    void consumer_dispatchesOrderCreatedAndOrderPaid() {
        IEmailService mockEmailService = mock(IEmailService.class);
        EmailConsumer consumer = new EmailConsumer(mockEmailService);

        EmailMessage createdMsg = EmailMessage.builder()
                .messageId("m1")
                .emailType(EmailProducer.TYPE_ORDER_CREATED)
                .recipientEmail("a@b.com")
                .build();
        EmailMessage paidMsg = EmailMessage.builder()
                .messageId("m2")
                .emailType(EmailProducer.TYPE_ORDER_PAID)
                .recipientEmail("a@b.com")
                .build();

        consumer.handleEmailMessage(createdMsg);
        consumer.handleEmailMessage(paidMsg);

        verify(mockEmailService).sendOrderCreatedEmail(createdMsg);
        verify(mockEmailService).sendOrderPaidEmail(paidMsg);
    }

    @Test
    void emailService_simulatedMode_doesNotInvokeJavaMailSender() {
        EmailService service = new EmailService(mailSender);
        ReflectionTestUtils.setField(service, "senderEmail", "");

        EmailMessage createdMsg = EmailMessage.builder()
                .emailType(EmailProducer.TYPE_ORDER_CREATED)
                .recipientEmail("customer@ptechstore.com")
                .fullName("Nguyen Van A")
                .subject("Xac nhan don hang")
                .payload(Map.of("orderCode", "ORD-1", "totalAmount", "100000"))
                .build();

        service.sendOrderCreatedEmail(createdMsg);
        service.sendOrderPaidEmail(createdMsg);

        verifyNoInteractions(mailSender);
    }

    @Test
    void emailService_configuredSender_sendsMimeMessageAndEscapesHtml() throws Exception {
        EmailService service = new EmailService(mailSender);
        ReflectionTestUtils.setField(service, "senderEmail", "noreply@ptechstore.com");

        MimeMessage createdMime = new MimeMessage(Session.getInstance(new Properties()));
        MimeMessage paidMime = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(createdMime, paidMime);

        EmailProducer producer = new EmailProducer(rabbitTemplate);
        Order order = buildSampleOrder();
        List<OrderItem> items = buildSampleItems(order);

        producer.sendOrderCreatedEmailEvent(order, items);
        producer.sendOrderPaidEmailEvent(order, "VNP998877");

        ArgumentCaptor<EmailMessage> msgCaptor = ArgumentCaptor.forClass(EmailMessage.class);
        verify(rabbitTemplate, times(2))
                .convertAndSend(eq(MQConfig.EXCHANGE), eq(MQConfig.EMAIL_ROUTING_KEY), msgCaptor.capture());

        EmailMessage createdMsg = msgCaptor.getAllValues().get(0);
        EmailMessage paidMsg = msgCaptor.getAllValues().get(1);

        service.sendOrderCreatedEmail(createdMsg);
        service.sendOrderPaidEmail(paidMsg);

        verify(mailSender).send(createdMime);
        verify(mailSender).send(paidMime);

        String createdBody = extractHtmlContent(createdMime);
        assertFalse(createdBody.contains("<script>"));
        assertTrue(createdBody.contains("&lt;script&gt;"));
        assertTrue(createdBody.contains("Ban phim &lt;Co&gt; - SKU1"));
        assertTrue(createdBody.contains("1.950.000đ"));

        String paidBody = extractHtmlContent(paidMime);
        assertFalse(paidBody.contains("<script>"));
        assertTrue(paidBody.contains("VNP998877"));
        assertTrue(paidBody.contains("1.950.000đ"));
    }

    private String extractHtmlContent(MimeMessage mimeMessage) throws Exception {
        Object content = mimeMessage.getContent();
        if (content instanceof jakarta.mail.Multipart multipart) {
            return extractFromMultipart(multipart);
        }
        return String.valueOf(content);
    }

    private String extractFromMultipart(jakarta.mail.Multipart multipart) throws Exception {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < multipart.getCount(); i++) {
            Object partContent = multipart.getBodyPart(i).getContent();
            if (partContent instanceof jakarta.mail.Multipart nested) {
                sb.append(extractFromMultipart(nested));
            } else {
                sb.append(partContent);
            }
        }
        return sb.toString();
    }
}
