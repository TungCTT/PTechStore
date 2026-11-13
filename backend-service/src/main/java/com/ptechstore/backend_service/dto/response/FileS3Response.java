package com.ptechstore.backend_service.dto.response;

import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.Date;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class FileS3Response {
    String id;
    String name;
    String fileKey;
    String fileUrl;
    Date createdAt;
}

