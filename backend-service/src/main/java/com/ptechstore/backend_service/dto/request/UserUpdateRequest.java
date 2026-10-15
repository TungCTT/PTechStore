package com.ptechstore.backend_service.dto.request;

import com.ptechstore.backend_service.common.type.UserStatus;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.Set;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UserUpdateRequest {
    String fullName;

    @Pattern(regexp = "^\\d{9,11}$", message = "PHONE_INVALID")
    String phone;

    String avatarUrl;

    UserStatus status;

    @Size(min = 8, message = "INVALID_PASSWORD")
    String password;

    Set<String> roleIds;
}
