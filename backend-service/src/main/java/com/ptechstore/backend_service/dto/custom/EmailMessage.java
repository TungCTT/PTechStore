package com.ptechstore.backend_service.dto.custom;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.Date;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class EmailMessage {
    String messageId;
    String emailType;
    String recipientEmail;
    String fullName;
    String subject;
    Date createdAt;
    Map<String, Object> payload;
}

