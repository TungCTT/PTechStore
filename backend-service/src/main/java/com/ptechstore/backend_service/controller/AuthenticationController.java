package com.ptechstore.backend_service.controller;

import com.nimbusds.jose.JOSEException;
import com.ptechstore.backend_service.common.annotation.RateLimit;
import com.ptechstore.backend_service.common.type.RateLimitType;
import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.AuthenticationRequest;
import com.ptechstore.backend_service.dto.request.ForgotPasswordRequest;
import com.ptechstore.backend_service.dto.request.IntrospectRequest;
import com.ptechstore.backend_service.dto.request.LogoutRequest;
import com.ptechstore.backend_service.dto.request.RefreshRequest;
import com.ptechstore.backend_service.dto.request.ResetPasswordRequest;
import com.ptechstore.backend_service.dto.response.AuthenticationResponse;
import com.ptechstore.backend_service.dto.response.IntrospectResponse;
import com.ptechstore.backend_service.service.auth.AuthenticationService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;

import java.text.ParseException;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AuthenticationController {
    AuthenticationService authenticationService;

    @PostMapping("/outbound/authentication")
    ApiResponse<AuthenticationResponse> outboundAuthenticate(
            @RequestParam("code") String code
    ){
        var result = authenticationService.outboundAuthenticate(code);
        return ApiResponse.<AuthenticationResponse>builder().result(result).build();
    }

    @PostMapping("/token")
    @RateLimit(requests = 60, duration = 60, type = RateLimitType.IP)
    ApiResponse<AuthenticationResponse> authenticate(@RequestBody @Valid AuthenticationRequest request){
        var result = authenticationService.authenticate(request);
        return ApiResponse.<AuthenticationResponse>builder()
                .result(result)
                .build();
    }

    @PostMapping("/introspect")
    ApiResponse<IntrospectResponse> introspect(@RequestBody IntrospectRequest request)
            throws ParseException, JOSEException {
        var result = authenticationService.introspect(request);
        return ApiResponse.<IntrospectResponse>builder()
                .result(result)
                .build();
    }

    @PostMapping("/refresh")
    ApiResponse<AuthenticationResponse> refresh(@RequestBody RefreshRequest request)
            throws ParseException, JOSEException {
        var result = authenticationService.refreshToken(request);
        return ApiResponse.<AuthenticationResponse>builder()
                .result(result)
                .build();
    }

    @PostMapping("/logout")
    ApiResponse<Void> logout(@RequestBody LogoutRequest request)
            throws ParseException, JOSEException {
        authenticationService.logout(request);
        return ApiResponse.<Void>builder()
                .build();
    }

    @PostMapping("/forgot-password")
    @RateLimit(requests = 10, duration = 60, type = RateLimitType.IP)
    ApiResponse<Void> forgotPassword(@RequestBody @Valid ForgotPasswordRequest request) {
        authenticationService.forgotPassword(request);
        return ApiResponse.<Void>builder()
                .message("Mã OTP 6 số đã được gửi tới email của bạn")
                .build();
    }

    @PostMapping("/reset-password")
    @RateLimit(requests = 10, duration = 60, type = RateLimitType.IP)
    ApiResponse<Void> resetPassword(@RequestBody @Valid ResetPasswordRequest request) {
        authenticationService.resetPassword(request);
        return ApiResponse.<Void>builder()
                .message("Đặt lại mật khẩu thành công")
                .build();
    }
}
