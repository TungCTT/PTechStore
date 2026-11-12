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
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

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
        if (!StringUtils.hasText(senderEmail)) {
            log.info("📧 [SIMULATED EMAIL] To: {} | Name: {} | Subject: {}",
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
            helper.setText(buildWelcomeHtml(emailMessage.getFullName()), true);

            mailSender.send(mimeMessage);
            log.info("✅ Welcome email sent successfully to {}", emailMessage.getRecipientEmail());
        } catch (MessagingException e) {
            log.error("❌ Failed to send welcome email to {}", emailMessage.getRecipientEmail(), e);
        }
    }

    private String buildWelcomeHtml(String fullName) {
        String displayName = StringUtils.hasText(fullName) ? fullName : "Quý khách";
        return """
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
                    <h2 style="color: #3b5bfd; margin-top: 0;">Chào mừng đến với PTechStore! 🎉</h2>
                    <p>Xin chào <strong>%s</strong>,</p>
                    <p>Tài khoản của bạn tại <strong>PTechStore</strong> đã được đăng ký thành công.</p>
                    <p>Giờ đây bạn có thể đăng nhập để khám phá các sản phẩm công nghệ chính hãng, nhận ưu đãi thành viên và theo dõi đơn hàng dễ dàng.</p>
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
                    <p style="font-size: 13px; color: #6b7280;">Trân trọng,<br/>Đội ngũ PTechStore</p>
                </div>
                """.formatted(displayName);
    }
}

