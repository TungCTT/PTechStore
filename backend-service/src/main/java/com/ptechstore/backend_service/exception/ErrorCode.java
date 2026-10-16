package com.ptechstore.backend_service.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

@Getter
public enum ErrorCode {
    UNCATEGORIZED_EXCEPTION(9999, "Uncategorized error", HttpStatus.INTERNAL_SERVER_ERROR),
    INVALID_KEY(1001, "Uncategorized error", HttpStatus.BAD_REQUEST),
    USER_EXISTED(1002, "User existed", HttpStatus.BAD_REQUEST),
    USERNAME_INVALID(1003, "Username must be at least 3 characters", HttpStatus.BAD_REQUEST),
    INVALID_PASSWORD(1004, "Password must be at least 8 characters", HttpStatus.BAD_REQUEST),
    USER_NOT_EXISTED(1005, "User not existed", HttpStatus.NOT_FOUND),
    UNAUTHENTICATED(1006, "Unauthenticated", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(1007, "You do not have permission", HttpStatus.FORBIDDEN),
    EMAIL_INVALID(1008, "Email invalid", HttpStatus.BAD_REQUEST),
    PHONE_INVALID(1009, "Phone invalid", HttpStatus.BAD_REQUEST),
    FULLNAME_INVALID(1010, "Full name must not be blank", HttpStatus.BAD_REQUEST),
    ROLE_EXISTED(1011, "Role existed", HttpStatus.BAD_REQUEST),
    ROLE_NOT_EXISTED(1012, "Role not existed", HttpStatus.NOT_FOUND),
    PERMISSION_EXISTED(1013, "Permission existed", HttpStatus.BAD_REQUEST),
    PERMISSION_NOT_EXISTED(1014, "Permission not existed", HttpStatus.NOT_FOUND),
    TIER_EXISTED(1015, "Tier existed", HttpStatus.BAD_REQUEST),
    TIER_NOT_EXISTED(1016, "Tier not existed", HttpStatus.NOT_FOUND),
    USER_TIER_EXISTED(1017, "User already has a tier", HttpStatus.BAD_REQUEST),
    USER_TIER_NOT_EXISTED(1018, "User tier not existed", HttpStatus.NOT_FOUND),
    ADDRESS_NOT_EXISTED(1019, "Address not existed", HttpStatus.NOT_FOUND),
    INVALID_POINTS(1020, "Points must be greater than 0", HttpStatus.BAD_REQUEST),
    PHONE_EXISTED(1021, "Phone existed", HttpStatus.BAD_REQUEST),
    PASSWORD_EXISTED(1022,"User already has a password", HttpStatus.BAD_REQUEST),
    ;

    ErrorCode(int code, String message, HttpStatusCode statusCode) {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }

    private int code;
    private String message;
    private HttpStatusCode statusCode;
}