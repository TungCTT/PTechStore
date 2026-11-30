package com.ptechstore.backend_service.dto.request;

import com.ptechstore.backend_service.common.type.ModerationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ModerationUpdateRequest {
    @NotNull(message = "INVALID_KEY")
    ModerationStatus status;

    @Size(max = 1500)
    String adminReply;

    @Size(max = 1000)
    String adminNote;
}
