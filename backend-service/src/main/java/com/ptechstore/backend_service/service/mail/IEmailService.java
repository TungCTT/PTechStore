package com.ptechstore.backend_service.service.mail;

import com.ptechstore.backend_service.dto.custom.EmailMessage;

public interface IEmailService {
    void sendWelcomeEmail(EmailMessage emailMessage);
}

