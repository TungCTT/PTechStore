package com.ptechstore.backend_service.service.mail;

import com.ptechstore.backend_service.dto.custom.EmailMessage;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.util.HtmlUtils;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class EmailService implements IEmailService {
    JavaMailSender mailSender;

    @NonFinal
    @Value("${spring.mail.username:}")
    String senderEmail;

    @Override
    public void sendWelcomeEmail(EmailMessage emailMessage) {
        sendHtmlEmail(emailMessage, buildWelcomeHtml(emailMessage.getFullName()), "welcome email");
    }

    @Override
    public void sendOrderCreatedEmail(EmailMessage emailMessage) {
        sendHtmlEmail(emailMessage, buildOrderCreatedHtml(emailMessage), "order created email");
    }

    @Override
    public void sendOrderPaidEmail(EmailMessage emailMessage) {
        sendHtmlEmail(emailMessage, buildOrderPaidHtml(emailMessage), "order paid email");
    }

    @Override
    public void sendForgotPasswordOtpEmail(EmailMessage emailMessage) {
        sendHtmlEmail(emailMessage, buildForgotPasswordOtpHtml(emailMessage), "forgot password OTP email");
    }

    private void sendHtmlEmail(EmailMessage emailMessage, String htmlContent, String label) {
        if (!StringUtils.hasText(senderEmail)) {
            log.info("📧 [SIMULATED EMAIL] Type: {} | To: {} | Name: {} | Subject: {}",
                    emailMessage.getEmailType(),
                    emailMessage.getRecipientEmail(),
                    emailMessage.getFullName(),
                    emailMessage.getSubject());
            return;
        }

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");

            helper.setFrom(senderEmail);
            helper.setTo(emailMessage.getRecipientEmail());
            helper.setSubject(emailMessage.getSubject());
            helper.setText(htmlContent, true);

            mailSender.send(mimeMessage);
            log.info("✅ Sent {} successfully to {}", label, emailMessage.getRecipientEmail());
        } catch (MessagingException | MailException e) {
            log.error("❌ Failed to send {} to {}", label, emailMessage.getRecipientEmail(), e);
        }
    }

    private String buildWelcomeHtml(String fullName) {
        String displayName = escapeHtml(StringUtils.hasText(fullName) ? fullName : "Quý khách");
        return "<div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;\">"
                + "<h2 style=\"color: #3b5bfd; margin-top: 0;\">Chào mừng đến với PTechStore! 🎉</h2>"
                + "<p>Xin chào <strong>" + displayName + "</strong>,</p>"
                + "<p>Tài khoản của bạn tại <strong>PTechStore</strong> đã được đăng ký thành công.</p>"
                + "<p>Giờ đây bạn có thể đăng nhập để khám phá các sản phẩm công nghệ chính hãng, nhận ưu đãi thành viên và theo dõi đơn hàng dễ dàng.</p>"
                + "<hr style=\"border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;\" />"
                + "<p style=\"font-size: 13px; color: #6b7280;\">Trân trọng,<br/>Đội ngũ PTechStore</p>"
                + "</div>";
    }

    private String buildOrderCreatedHtml(EmailMessage emailMessage) {
        Map<String, Object> payload = emailMessage.getPayload() != null
                ? emailMessage.getPayload()
                : Collections.emptyMap();

        String displayName = escapeHtml(StringUtils.hasText(emailMessage.getFullName()) ? emailMessage.getFullName() : "Quý khách");
        String orderCode = escapeHtml(asString(payload.get("orderCode")));
        String rawPaymentMethod = asString(payload.get("paymentMethod"));
        String paymentMethodLabel = formatPaymentMethod(rawPaymentMethod);
        String recipientName = escapeHtml(asString(payload.get("recipientName")));
        String recipientPhone = escapeHtml(asString(payload.get("recipientPhone")));
        String shippingAddress = escapeHtml(asString(payload.get("shippingAddress")));
        String discountAmount = formatVnd(payload.get("discountAmount"));
        String shippingFee = formatVnd(payload.get("shippingFee"));
        String totalAmount = formatVnd(payload.get("totalAmount"));

        StringBuilder sb = new StringBuilder();
        sb.append("<div style=\"font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px; color: #111827;\">");
        sb.append("<h2 style=\"color: #d70018; margin-top: 0;\">Xác nhận đặt hàng thành công</h2>");
        sb.append("<p>Xin chào <strong>").append(displayName).append("</strong>,</p>");
        sb.append("<p>Cảm ơn bạn đã đặt hàng tại <strong>PTechStore</strong>. Đơn hàng <strong>#")
                .append(orderCode).append("</strong> của bạn đã được ghi nhận với thông tin như sau:</p>");

        sb.append("<div style=\"background: #f9fafb; padding: 14px 16px; border-radius: 8px; margin: 16px 0; font-size: 14px;\">");
        sb.append("<p style=\"margin: 4px 0;\"><strong>Mã đơn hàng:</strong> #").append(orderCode).append("</p>");
        sb.append("<p style=\"margin: 4px 0;\"><strong>Phương thức thanh toán:</strong> ").append(paymentMethodLabel).append("</p>");
        sb.append("<p style=\"margin: 4px 0;\"><strong>Người nhận:</strong> ").append(recipientName);
        if (StringUtils.hasText(recipientPhone)) {
            sb.append(" - ").append(recipientPhone);
        }
        sb.append("</p>");
        sb.append("<p style=\"margin: 4px 0;\"><strong>Địa chỉ nhận hàng:</strong> ").append(shippingAddress).append("</p>");
        sb.append("</div>");

        if ("VNPAY".equalsIgnoreCase(rawPaymentMethod)) {
            sb.append("<p style=\"background: #fffbeb; border: 1px solid #fde68a; color: #92400e; padding: 10px 14px; border-radius: 8px; font-size: 13px;\">")
                    .append("Lưu ý: Đối với đơn thanh toán qua VNPAY, vui lòng hoàn tất thanh toán trong vòng <strong>15 phút</strong> kể từ khi đặt hàng để tránh đơn hàng tự động hủy.")
                    .append("</p>");
        }

        Object rawItems = payload.get("items");
        if (rawItems instanceof List<?> itemList && !itemList.isEmpty()) {
            sb.append("<table style=\"width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;\">");
            sb.append("<thead><tr style=\"background: #f3f4f6; text-align: left;\">")
                    .append("<th style=\"padding: 8px; border-bottom: 1px solid #e5e7eb;\">Sản phẩm</th>")
                    .append("<th style=\"padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: center;\">SL</th>")
                    .append("<th style=\"padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: right;\">Đơn giá</th>")
                    .append("<th style=\"padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: right;\">Thành tiền</th>")
                    .append("</tr></thead><tbody>");
            for (Object entry : itemList) {
                if (entry instanceof Map<?, ?> itemMap) {
                    String itemName = escapeHtml(asString(itemMap.get("itemName")));
                    String quantity = escapeHtml(asString(itemMap.get("quantity")));
                    String unitPrice = formatVnd(itemMap.get("unitPrice"));
                    String subtotal = formatVnd(itemMap.get("subtotal"));
                    sb.append("<tr>")
                            .append("<td style=\"padding: 8px; border-bottom: 1px solid #f3f4f6;\">").append(itemName).append("</td>")
                            .append("<td style=\"padding: 8px; border-bottom: 1px solid #f3f4f6; text-align: center;\">").append(quantity).append("</td>")
                            .append("<td style=\"padding: 8px; border-bottom: 1px solid #f3f4f6; text-align: right;\">").append(unitPrice).append("</td>")
                            .append("<td style=\"padding: 8px; border-bottom: 1px solid #f3f4f6; text-align: right;\"><strong>").append(subtotal).append("</strong></td>")
                            .append("</tr>");
                }
            }
            sb.append("</tbody></table>");
        }

        sb.append("<div style=\"text-align: right; font-size: 14px; margin-top: 12px;\">");
        sb.append("<p style=\"margin: 4px 0;\">Giảm giá: <strong>-").append(discountAmount).append("</strong></p>");
        sb.append("<p style=\"margin: 4px 0;\">Phí vận chuyển: <strong>").append(shippingFee).append("</strong></p>");
        sb.append("<p style=\"margin: 8px 0 0; font-size: 16px; color: #d70018;\">Tổng thanh toán: <strong>").append(totalAmount).append("</strong></p>");
        sb.append("</div>");

        sb.append("<hr style=\"border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;\" />");
        sb.append("<p style=\"font-size: 13px; color: #6b7280;\">Trân trọng,<br/>Đội ngũ PTechStore</p>");
        sb.append("</div>");
        return sb.toString();
    }

    private String buildOrderPaidHtml(EmailMessage emailMessage) {
        Map<String, Object> payload = emailMessage.getPayload() != null
                ? emailMessage.getPayload()
                : Collections.emptyMap();

        String displayName = escapeHtml(StringUtils.hasText(emailMessage.getFullName()) ? emailMessage.getFullName() : "Quý khách");
        String orderCode = escapeHtml(asString(payload.get("orderCode")));
        String paymentMethodLabel = formatPaymentMethod(asString(payload.get("paymentMethod")));
        String recipientName = escapeHtml(asString(payload.get("recipientName")));
        String shippingAddress = escapeHtml(asString(payload.get("shippingAddress")));
        String transactionCode = escapeHtml(asString(payload.get("transactionCode")));
        String paidAt = escapeHtml(asString(payload.get("paidAt")));
        String totalAmount = formatVnd(payload.get("totalAmount"));

        StringBuilder sb = new StringBuilder();
        sb.append("<div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px; color: #111827;\">");
        sb.append("<h2 style=\"color: #16a34a; margin-top: 0;\">Thanh toán đơn hàng thành công ✓</h2>");
        sb.append("<p>Xin chào <strong>").append(displayName).append("</strong>,</p>");
        sb.append("<p>Chúng tôi xác nhận đã nhận đủ thanh toán cho đơn hàng <strong>#")
                .append(orderCode).append("</strong> tại <strong>PTechStore</strong>.</p>");

        sb.append("<div style=\"background: #f0fdf4; border: 1px solid #bbf7d0; padding: 14px 16px; border-radius: 8px; margin: 16px 0; font-size: 14px;\">");
        sb.append("<p style=\"margin: 4px 0;\"><strong>Mã đơn hàng:</strong> #").append(orderCode).append("</p>");
        sb.append("<p style=\"margin: 4px 0;\"><strong>Phương thức thanh toán:</strong> ").append(paymentMethodLabel).append("</p>");
        if (StringUtils.hasText(transactionCode)) {
            sb.append("<p style=\"margin: 4px 0;\"><strong>Mã giao dịch:</strong> ").append(transactionCode).append("</p>");
        }
        if (StringUtils.hasText(paidAt)) {
            sb.append("<p style=\"margin: 4px 0;\"><strong>Thời gian thanh toán:</strong> ").append(paidAt).append("</p>");
        }
        sb.append("<p style=\"margin: 4px 0;\"><strong>Người nhận:</strong> ").append(recipientName).append("</p>");
        sb.append("<p style=\"margin: 4px 0;\"><strong>Địa chỉ nhận hàng:</strong> ").append(shippingAddress).append("</p>");
        sb.append("<p style=\"margin: 8px 0 0; font-size: 16px; color: #15803d;\"><strong>Số tiền đã thanh toán: ").append(totalAmount).append("</strong></p>");
        sb.append("</div>");

        sb.append("<p style=\"font-size: 14px;\">Điểm thưởng thành viên (nếu đủ điều kiện) đã được tự động cộng vào tài khoản của bạn.</p>");
        sb.append("<hr style=\"border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;\" />");
        sb.append("<p style=\"font-size: 13px; color: #6b7280;\">Trân trọng,<br/>Đội ngũ PTechStore</p>");
        sb.append("</div>");
        return sb.toString();
    }

    private String buildForgotPasswordOtpHtml(EmailMessage emailMessage) {
        Map<String, Object> payload = emailMessage.getPayload() != null
                ? emailMessage.getPayload()
                : Collections.emptyMap();

        String displayName = escapeHtml(StringUtils.hasText(emailMessage.getFullName()) ? emailMessage.getFullName() : "Quý khách");
        String otp = escapeHtml(asString(payload.get("otp")));
        String expireMinutes = escapeHtml(asString(payload.get("expireMinutes")));
        if (!StringUtils.hasText(expireMinutes)) {
            expireMinutes = "5";
        }

        return "<div style=\"font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px; color: #111827;\">"
                + "<h2 style=\"color: #3b5bfd; margin-top: 0;\">Khôi phục mật khẩu PTechStore</h2>"
                + "<p>Xin chào <strong>" + displayName + "</strong>,</p>"
                + "<p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Vui lòng sử dụng mã OTP gồm 6 chữ số bên dưới:</p>"
                + "<div style=\"background: #f3f4ff; border: 1px dashed #6366f1; border-radius: 10px; padding: 18px; text-align: center; margin: 20px 0;\">"
                + "<span style=\"font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #3b5bfd;\">" + otp + "</span>"
                + "</div>"
                + "<p style=\"font-size: 14px;\">Mã OTP có hiệu lực trong vòng <strong>" + expireMinutes + " phút</strong> và chỉ sử dụng được một lần.</p>"
                + "<p style=\"font-size: 13px; color: #6b7280;\">Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email và không chia sẻ mã OTP cho bất kỳ ai.</p>"
                + "<hr style=\"border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;\" />"
                + "<p style=\"font-size: 13px; color: #6b7280;\">Trân trọng,<br/>Đội ngũ PTechStore</p>"
                + "</div>";
    }

    private String formatPaymentMethod(String method) {
        if (!StringUtils.hasText(method)) {
            return "";
        }
        return switch (method.trim().toUpperCase()) {
            case "COD" -> "Thanh toán khi nhận hàng / Tại cửa hàng (COD)";
            case "VNPAY" -> "VNPAY";
            case "BANK_TRANSFER" -> "Chuyển khoản ngân hàng";
            case "MOMO" -> "Ví MoMo";
            case "CREDIT_CARD" -> "Thẻ tín dụng";
            default -> escapeHtml(method);
        };
    }

    private String formatVnd(Object rawAmount) {
        BigDecimal amount = BigDecimal.ZERO;
        if (rawAmount != null) {
            try {
                amount = new BigDecimal(String.valueOf(rawAmount));
            } catch (NumberFormatException ignored) {
                amount = BigDecimal.ZERO;
            }
        }
        DecimalFormatSymbols symbols = new DecimalFormatSymbols();
        symbols.setGroupingSeparator('.');
        DecimalFormat formatter = new DecimalFormat("#,###", symbols);
        return formatter.format(amount) + "đ";
    }

    private String asString(Object value) {
        return value == null ? "" : String.valueOf(value);
    }

    private String escapeHtml(String value) {
        return value == null ? "" : HtmlUtils.htmlEscape(value);
    }
}

