package com.ptechstore.backend_service.dto.response;

import com.ptechstore.backend_service.common.type.UserStatus;
import lombok.*;
import lombok.experimental.FieldDefaults;

import java.util.Date;
import java.util.Set;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UserResponse {
    String id;
    String fullName;
    String email;
    String phone;
    String avatarUrl;
    UserStatus status;
    Set<RoleResponse> roles;
    String tierName;
    Integer points;
    Boolean noPassword;
    Date createdAt;
    Date updatedAt;
}
