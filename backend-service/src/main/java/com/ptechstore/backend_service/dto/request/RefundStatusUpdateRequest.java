package com.ptechstore.backend_service.dto.request;

import com.ptechstore.backend_service.common.type.RefundStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class RefundStatusUpdateRequest {
    @NotNull
    RefundStatus status;

    @Size(max = 1000)
    String adminNote;
}
