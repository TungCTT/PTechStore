package com.ptechstore.backend_service.producer;

import com.ptechstore.backend_service.configuration.MQConfig;
import com.ptechstore.backend_service.dto.custom.EmailMessage;
import com.ptechstore.backend_service.model.Order;
import com.ptechstore.backend_service.model.OrderItem;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class EmailProducer {
    public static final String TYPE_WELCOME_REGISTER = "WELCOME_REGISTER";
    public static final String TYPE_ORDER_CREATED = "ORDER_CREATED";
    public static final String TYPE_ORDER_PAID = "ORDER_PAID";
    public static final String TYPE_FORGOT_PASSWORD_OTP = "FORGOT_PASSWORD_OTP";

    static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    static final DateTimeFormatter PAID_AT_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    RabbitTemplate rabbitTemplate;

    public void sendWelcomeEmailEvent(String recipientEmail, String fullName) {
        EmailMessage message = EmailMessage.builder()
                .messageId(UUID.randomUUID().toString())
                .emailType(TYPE_WELCOME_REGISTER)
                .recipientEmail(recipientEmail)
                .fullName(fullName)
                .subject("Chào mừng bạn đến với PTechStore!")
                .createdAt(new Date())
                .build();

        publishAfterCommit(message);
    }

    public void sendOrderCreatedEmailEvent(Order order, List<OrderItem> items) {
        if (order == null || order.getUser() == null || !StringUtils.hasText(order.getUser().getEmail())) {
            return;
        }

        String fullName = StringUtils.hasText(order.getUser().getFullName())
                ? order.getUser().getFullName()
                : order.getRecipientName();

        List<Map<String, Object>> itemPayloads = new ArrayList<>();
        if (items != null) {
            for (OrderItem item : items) {
                if (item == null) {
                    continue;
                }
                Map<String, Object> itemMap = new LinkedHashMap<>();
                itemMap.put("itemName", item.getItemName());
                itemMap.put("quantity", item.getQuantity());
                itemMap.put("unitPrice", item.getUnitPrice() != null ? item.getUnitPrice().toPlainString() : "0");
                itemMap.put("subtotal", item.getSubtotal() != null ? item.getSubtotal().toPlainString() : "0");
                itemPayloads.add(itemMap);
            }
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("orderCode", order.getOrderCode());
        payload.put("paymentMethod", order.getPaymentMethod() != null ? order.getPaymentMethod().name() : "");
        payload.put("recipientName", order.getRecipientName());
        payload.put("recipientPhone", order.getRecipientPhone());
        payload.put("shippingAddress", order.getShippingAddress());
        payload.put("discountAmount", order.getDiscountAmount() != null ? order.getDiscountAmount().toPlainString() : "0");
        payload.put("shippingFee", order.getShippingFee() != null ? order.getShippingFee().toPlainString() : "0");
        payload.put("totalAmount", order.getTotalAmount() != null ? order.getTotalAmount().toPlainString() : "0");
        payload.put("items", itemPayloads);

        EmailMessage message = EmailMessage.builder()
                .messageId(UUID.randomUUID().toString())
                .emailType(TYPE_ORDER_CREATED)
                .recipientEmail(order.getUser().getEmail())
                .fullName(fullName)
                .subject("Xác nhận đơn hàng #" + order.getOrderCode() + " - PTechStore")
                .createdAt(new Date())
                .payload(payload)
                .build();

        publishAfterCommit(message);
    }

    public void sendOrderPaidEmailEvent(Order order, String transactionCode) {
        if (order == null || order.getUser() == null || !StringUtils.hasText(order.getUser().getEmail())) {
            return;
        }

        String fullName = StringUtils.hasText(order.getUser().getFullName())
                ? order.getUser().getFullName()
                : order.getRecipientName();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("orderCode", order.getOrderCode());
        payload.put("paymentMethod", order.getPaymentMethod() != null ? order.getPaymentMethod().name() : "");
        payload.put("recipientName", order.getRecipientName());
        payload.put("shippingAddress", order.getShippingAddress());
        payload.put("totalAmount", order.getTotalAmount() != null ? order.getTotalAmount().toPlainString() : "0");
        payload.put("transactionCode", StringUtils.hasText(transactionCode) ? transactionCode : "");
        payload.put("paidAt", LocalDateTime.now(VN_ZONE).format(PAID_AT_FORMATTER));

        EmailMessage message = EmailMessage.builder()
                .messageId(UUID.randomUUID().toString())
                .emailType(TYPE_ORDER_PAID)
                .recipientEmail(order.getUser().getEmail())
                .fullName(fullName)
                .subject("Thanh toán thành công đơn hàng #" + order.getOrderCode() + " - PTechStore")
                .createdAt(new Date())
                .payload(payload)
                .build();

        publishAfterCommit(message);
    }

    public void sendForgotPasswordOtpEmailEvent(String recipientEmail, String fullName, String otp, int expireMinutes) {
        if (!StringUtils.hasText(recipientEmail) || !StringUtils.hasText(otp)) {
            return;
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("otp", otp);
        payload.put("expireMinutes", expireMinutes);

        EmailMessage message = EmailMessage.builder()
                .messageId(UUID.randomUUID().toString())
                .emailType(TYPE_FORGOT_PASSWORD_OTP)
                .recipientEmail(recipientEmail)
                .fullName(fullName)
                .subject("Mã OTP khôi phục mật khẩu - PTechStore")
                .createdAt(new Date())
                .payload(payload)
                .build();

        publishAfterCommit(message);
    }

    private void publishAfterCommit(EmailMessage message) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    publish(message);
                }
            });
        } else {
            publish(message);
        }
    }

    private void publish(EmailMessage message) {
        try {
            rabbitTemplate.convertAndSend(MQConfig.EXCHANGE, MQConfig.EMAIL_ROUTING_KEY, message);
            log.info("📤 [RabbitMQ Producer] Published {} event to '{}' for {}",
                    message.getEmailType(), MQConfig.EMAIL_QUEUE, message.getRecipientEmail());
        } catch (Exception e) {
            log.error("❌ [RabbitMQ Producer] Failed to publish {} email event for {}",
                    message.getEmailType(), message.getRecipientEmail(), e);
        }
    }
}
