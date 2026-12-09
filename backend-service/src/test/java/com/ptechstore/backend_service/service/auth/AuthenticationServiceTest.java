package com.ptechstore.backend_service.service.auth;

import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.dto.request.AuthenticationRequest;
import com.ptechstore.backend_service.dto.request.ExchangeTokenRequest;
import com.ptechstore.backend_service.dto.request.IntrospectRequest;
import com.ptechstore.backend_service.dto.request.LogoutRequest;
import com.ptechstore.backend_service.dto.request.RefreshRequest;
import com.ptechstore.backend_service.dto.response.AuthenticationResponse;
import com.ptechstore.backend_service.dto.response.ExchangeTokenResponse;
import com.ptechstore.backend_service.dto.response.IntrospectResponse;
import com.ptechstore.backend_service.dto.response.OutboundUserResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.InvalidatedToken;
import com.ptechstore.backend_service.model.Permission;
import com.ptechstore.backend_service.model.Role;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.InvalidatedTokenRepository;
import com.ptechstore.backend_service.repository.RoleRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.repository.http.OutboundIdentityClient;
import com.ptechstore.backend_service.repository.http.OutboundUserClient;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthenticationServiceTest {

    // 64+ byte key required by HS512 MACSigner
    private static final String TEST_SIGNER_KEY =
            "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    @Mock
    private UserRepository userRepository;
    @Mock
    private InvalidatedTokenRepository invalidatedTokenRepository;
    @Mock
    private RoleRepository roleRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private OutboundIdentityClient outboundIdentityClient;
    @Mock
    private OutboundUserClient outboundUserClient;
    @Mock
    private ILoyaltyPointService loyaltyPointService;

    private AuthenticationService authenticationService;

    @BeforeEach
    void setUp() {
        authenticationService = new AuthenticationService(
                userRepository,
                invalidatedTokenRepository,
                roleRepository,
                passwordEncoder,
                outboundIdentityClient,
                outboundUserClient,
                loyaltyPointService
        );
        ReflectionTestUtils.setField(authenticationService, "signerKey", TEST_SIGNER_KEY);
        ReflectionTestUtils.setField(authenticationService, "validDuration", 3600L);
        ReflectionTestUtils.setField(authenticationService, "refreshableDuration", 36000L);
    }

    private User buildSampleUser() {
        Role userRole = new Role();
        userRole.setName("USER");

        User user = new User();
        user.setId("user-1");
        user.setEmail("customer@ptechstore.com");
        user.setFullName("Nguyen Van A");
        user.setPassword("$2a$10$hashedPassword");
        user.setRoles(Set.of(userRole));
        return user;
    }

    @Test
    void authenticate_withValidCredentials_returnsJwtToken() {
        User user = buildSampleUser();
        when(userRepository.findByEmail("customer@ptechstore.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", user.getPassword())).thenReturn(true);

        AuthenticationResponse response = authenticationService.authenticate(
                AuthenticationRequest.builder()
                        .email("customer@ptechstore.com")
                        .password("secret123")
                        .build()
        );

        assertTrue(response.isAuthenticated());
        assertNotNull(response.getToken());
        assertFalse(response.getToken().isBlank());
    }

    @Test
    void authenticate_whenUserNotFound_throwsUserNotExisted() {
        when(userRepository.findByEmail("missing@ptechstore.com")).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () ->
                authenticationService.authenticate(AuthenticationRequest.builder()
                        .email("missing@ptechstore.com")
                        .password("secret123")
                        .build()));

        assertEquals(ErrorCode.USER_NOT_EXISTED, ex.getErrorCode());
    }

    @Test
    void authenticate_withWrongPassword_throwsUnauthenticated() {
        User user = buildSampleUser();
        when(userRepository.findByEmail("customer@ptechstore.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongpass", user.getPassword())).thenReturn(false);

        AppException ex = assertThrows(AppException.class, () ->
                authenticationService.authenticate(AuthenticationRequest.builder()
                        .email("customer@ptechstore.com")
                        .password("wrongpass")
                        .build()));

        assertEquals(ErrorCode.UNAUTHENTICATED, ex.getErrorCode());
    }

    @Test
    void introspect_withValidActiveToken_returnsTrue() throws Exception {
        User user = buildSampleUser();
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", user.getPassword())).thenReturn(true);
        when(invalidatedTokenRepository.existsById(anyString())).thenReturn(false);

        String token = authenticationService.authenticate(
                AuthenticationRequest.builder().email(user.getEmail()).password("secret123").build()
        ).getToken();

        IntrospectResponse introspect = authenticationService.introspect(
                IntrospectRequest.builder().token(token).build()
        );

        assertTrue(introspect.isValid());
    }

    @Test
    void introspect_whenTokenWasInvalidated_returnsFalse() throws Exception {
        User user = buildSampleUser();
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", user.getPassword())).thenReturn(true);
        when(invalidatedTokenRepository.existsById(anyString())).thenReturn(true);

        String token = authenticationService.authenticate(
                AuthenticationRequest.builder().email(user.getEmail()).password("secret123").build()
        ).getToken();

        IntrospectResponse introspect = authenticationService.introspect(
                IntrospectRequest.builder().token(token).build()
        );

        assertFalse(introspect.isValid());
    }

    @Test
    void logout_savesTokenJtiToInvalidatedTokenRepository() throws Exception {
        User user = buildSampleUser();
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", user.getPassword())).thenReturn(true);
        when(invalidatedTokenRepository.existsById(anyString())).thenReturn(false);

        String token = authenticationService.authenticate(
                AuthenticationRequest.builder().email(user.getEmail()).password("secret123").build()
        ).getToken();

        authenticationService.logout(LogoutRequest.builder().token(token).build());

        ArgumentCaptor<InvalidatedToken> captor = ArgumentCaptor.forClass(InvalidatedToken.class);
        verify(invalidatedTokenRepository).save(captor.capture());
        assertNotNull(captor.getValue().getId());
        assertNotNull(captor.getValue().getExpiryTime());
    }

    @Test
    void refreshToken_invalidatesOldTokenAndIssuesNewToken() throws Exception {
        User user = buildSampleUser();
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", user.getPassword())).thenReturn(true);
        when(invalidatedTokenRepository.existsById(anyString())).thenReturn(false);

        String oldToken = authenticationService.authenticate(
                AuthenticationRequest.builder().email(user.getEmail()).password("secret123").build()
        ).getToken();

        AuthenticationResponse refreshed = authenticationService.refreshToken(
                RefreshRequest.builder().token(oldToken).build()
        );

        assertTrue(refreshed.isAuthenticated());
        assertNotNull(refreshed.getToken());
        assertNotEquals(oldToken, refreshed.getToken());
        verify(invalidatedTokenRepository).save(any(InvalidatedToken.class));
    }

    @Test
    void outboundAuthenticate_createsNewGoogleUserAndReturnsToken() {
        ReflectionTestUtils.setField(authenticationService, "CLIENT_ID", "cid");
        ReflectionTestUtils.setField(authenticationService, "CLIENT_SECRET", "csec");
        ReflectionTestUtils.setField(authenticationService, "REDIRECT_URI", "http://localhost:3000/auth");
        ReflectionTestUtils.setField(authenticationService, "GRANT_TYPE", "authorization_code");

        when(outboundIdentityClient.exchangeToken(any(ExchangeTokenRequest.class)))
                .thenReturn(ExchangeTokenResponse.builder().accessToken("google-at").build());
        when(outboundUserClient.getUserInfo("json", "google-at"))
                .thenReturn(OutboundUserResponse.builder()
                        .email("google@ptech.vn").name("Google User").picture("https://pic").build());

        Permission perm = new Permission();
        perm.setName("READ_ORDER");
        Role userRole = new Role();
        userRole.setName(PredefinedRole.USER_ROLE);
        userRole.setPermissions(Set.of(perm));
        when(roleRepository.findByName(PredefinedRole.USER_ROLE)).thenReturn(Optional.of(userRole));
        when(userRepository.findByEmail("google@ptech.vn")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        AuthenticationResponse res = authenticationService.outboundAuthenticate("auth-code-123");

        assertNotNull(res.getToken());
        verify(loyaltyPointService).ensureUserTierInitialized(any(User.class));
    }

    @Test
    void logout_whenTokenAlreadyInvalidated_swallowsAppException() throws Exception {
        User user = buildSampleUser();
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", user.getPassword())).thenReturn(true);
        when(invalidatedTokenRepository.existsById(anyString())).thenReturn(true);

        String token = authenticationService.authenticate(
                AuthenticationRequest.builder().email(user.getEmail()).password("secret123").build()
        ).getToken();

        assertDoesNotThrow(() -> authenticationService.logout(LogoutRequest.builder().token(token).build()));
        verify(invalidatedTokenRepository, never()).save(any());
    }
}
