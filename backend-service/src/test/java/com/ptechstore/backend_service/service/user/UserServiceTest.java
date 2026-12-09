package com.ptechstore.backend_service.service.user;

import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.common.type.UserStatus;
import com.ptechstore.backend_service.dto.request.PasswordCreationRequest;
import com.ptechstore.backend_service.dto.request.UserCreationRequest;
import com.ptechstore.backend_service.dto.request.UserUpdateRequest;
import com.ptechstore.backend_service.dto.response.UserResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Permission;
import com.ptechstore.backend_service.model.Role;
import com.ptechstore.backend_service.model.Tier;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.model.UserTier;
import com.ptechstore.backend_service.producer.EmailProducer;
import com.ptechstore.backend_service.repository.RoleRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.repository.UserTierRepository;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    UserRepository userRepository;
    @Mock
    RoleRepository roleRepository;
    @Mock
    UserTierRepository userTierRepository;
    @Mock
    PasswordEncoder passwordEncoder;
    @Mock
    EmailProducer emailProducer;
    @Mock
    ILoyaltyPointService loyaltyPointService;

    @InjectMocks
    UserService userService;

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void mockAuth(String email) {
        SecurityContextHolder.getContext()
                .setAuthentication(new UsernamePasswordAuthenticationToken(email, null, List.of()));
    }

    private User buildUser(String id, String email) {
        Permission perm = new Permission();
        perm.setId("p-1");
        perm.setName("READ_DATA");

        Role role = new Role();
        role.setId("r-1");
        role.setName(PredefinedRole.USER_ROLE);
        role.setPermissions(new HashSet<>(Set.of(perm)));

        User user = new User();
        user.setId(id);
        user.setFullName("Nguyen Van A");
        user.setEmail(email);
        user.setPhone("0912345678");
        user.setPassword("encoded");
        user.setStatus(UserStatus.ACTIVE);
        user.setRoles(new HashSet<>(Set.of(role)));
        return user;
    }

    @Test
    void createUser_validRequest_initializesTierAndSendsWelcomeEmail() {
        UserCreationRequest req = UserCreationRequest.builder()
                .fullName("Nguyen Van A")
                .email("a@ptech.vn")
                .phone("0912345678")
                .password("Password123")
                .avatarUrl("https://cdn.ptech.vn/a.png")
                .build();

        Role userRole = new Role();
        userRole.setId("r-1");
        userRole.setName(PredefinedRole.USER_ROLE);

        when(userRepository.existsByEmail("a@ptech.vn")).thenReturn(false);
        when(userRepository.existsByPhone("0912345678")).thenReturn(false);
        when(passwordEncoder.encode("Password123")).thenReturn("hashed-pw");
        when(roleRepository.findByName(PredefinedRole.USER_ROLE)).thenReturn(Optional.of(userRole));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId("u-1");
            return u;
        });

        Tier tier = new Tier();
        tier.setTierName("Member");
        UserTier userTier = new UserTier();
        userTier.setTier(tier);
        userTier.setPoints(0);
        when(userTierRepository.findByUser_Id("u-1")).thenReturn(Optional.of(userTier));

        UserResponse res = userService.createUser(req);

        assertEquals("u-1", res.getId());
        assertEquals("Member", res.getTierName());
        assertEquals(0, res.getPoints());
        verify(loyaltyPointService).ensureUserTierInitialized(any(User.class));
        verify(emailProducer).sendWelcomeEmailEvent("a@ptech.vn", "Nguyen Van A");
    }

    @Test
    void createUser_duplicateEmailOrPhone_throwsExpectedError() {
        UserCreationRequest req = UserCreationRequest.builder()
                .email("dup@ptech.vn")
                .phone("0900000001")
                .build();

        when(userRepository.existsByEmail("dup@ptech.vn")).thenReturn(true);
        AppException ex1 = assertThrows(AppException.class, () -> userService.createUser(req));
        assertEquals(ErrorCode.USER_EXISTED, ex1.getErrorCode());

        when(userRepository.existsByEmail("dup@ptech.vn")).thenReturn(false);
        when(userRepository.existsByPhone("0900000001")).thenReturn(true);
        AppException ex2 = assertThrows(AppException.class, () -> userService.createUser(req));
        assertEquals(ErrorCode.PHONE_EXISTED, ex2.getErrorCode());
    }

    @Test
    void createPassword_oauthUserWithoutPassword_setsEncodedPassword() {
        mockAuth("oauth@ptech.vn");
        User user = buildUser("u-2", "oauth@ptech.vn");
        user.setPassword(null);

        when(userRepository.findByEmail("oauth@ptech.vn")).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("NewPass123")).thenReturn("enc-new");

        userService.createPassword(PasswordCreationRequest.builder().password("NewPass123").build());

        assertEquals("enc-new", user.getPassword());
        verify(userRepository).save(user);
    }

    @Test
    void createPassword_alreadyHasPassword_throwsPasswordExisted() {
        mockAuth("a@ptech.vn");
        User user = buildUser("u-1", "a@ptech.vn");

        when(userRepository.findByEmail("a@ptech.vn")).thenReturn(Optional.of(user));

        AppException ex = assertThrows(AppException.class,
                () -> userService.createPassword(PasswordCreationRequest.builder().password("NewPass123").build()));
        assertEquals(ErrorCode.PASSWORD_EXISTED, ex.getErrorCode());
    }

    @Test
    void getUsersAndGetUserAndGetMyInfo_returnMappedResponses() {
        mockAuth("a@ptech.vn");
        User user = buildUser("u-1", "a@ptech.vn");
        user.setPassword(null);

        when(userRepository.findAll()).thenReturn(List.of(user));
        when(userRepository.findById("u-1")).thenReturn(Optional.of(user));
        when(userRepository.findByEmail("a@ptech.vn")).thenReturn(Optional.of(user));
        when(userTierRepository.findByUser_Id("u-1")).thenReturn(Optional.empty());

        assertEquals(1, userService.getUsers().size());
        assertEquals("u-1", userService.getUser("u-1").getId());

        UserResponse myInfo = userService.getMyInfo();
        assertTrue(myInfo.getNoPassword());
        assertNull(myInfo.getTierName());
    }

    @Test
    void updateMyInfo_validUpdateAndDuplicatePhone() {
        mockAuth("a@ptech.vn");
        User user = buildUser("u-1", "a@ptech.vn");
        when(userRepository.findByEmail("a@ptech.vn")).thenReturn(Optional.of(user));

        UserUpdateRequest dupReq = UserUpdateRequest.builder().phone("0999888777").build();
        when(userRepository.existsByPhoneAndIdNot("0999888777", "u-1")).thenReturn(true);
        AppException ex = assertThrows(AppException.class, () -> userService.updateMyInfo(dupReq));
        assertEquals(ErrorCode.PHONE_EXISTED, ex.getErrorCode());

        UserUpdateRequest okReq = UserUpdateRequest.builder()
                .fullName("Updated Name")
                .phone("0988777666")
                .avatarUrl("https://cdn.ptech.vn/new.png")
                .password("NewPass123")
                .build();
        when(userRepository.existsByPhoneAndIdNot("0988777666", "u-1")).thenReturn(false);
        when(passwordEncoder.encode("NewPass123")).thenReturn("enc-pw");
        when(userRepository.save(user)).thenReturn(user);
        when(userTierRepository.findByUser_Id("u-1")).thenReturn(Optional.empty());

        UserResponse res = userService.updateMyInfo(okReq);
        assertEquals("Updated Name", res.getFullName());
        assertEquals("0988777666", res.getPhone());
        assertFalse(res.getNoPassword());
    }

    @Test
    void updateUserAndDeleteUser_coverSuccessAndNotFound() {
        User user = buildUser("u-1", "a@ptech.vn");
        Role adminRole = new Role();
        adminRole.setId("r-admin");
        adminRole.setName(PredefinedRole.ADMIN_ROLE);

        when(userRepository.findById("u-1")).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("AdminPass1")).thenReturn("enc-admin");
        when(roleRepository.findAllById(Set.of("r-admin"))).thenReturn(List.of(adminRole));
        when(userRepository.save(user)).thenReturn(user);
        when(userTierRepository.findByUser_Id("u-1")).thenReturn(Optional.empty());

        UserUpdateRequest req = UserUpdateRequest.builder()
                .fullName("Admin Updated")
                .phone("0911222333")
                .avatarUrl("https://cdn.ptech.vn/u.png")
                .status(UserStatus.INACTIVE)
                .password("AdminPass1")
                .roleIds(Set.of("r-admin"))
                .build();

        UserResponse updated = userService.updateUser("u-1", req);
        assertEquals("Admin Updated", updated.getFullName());
        assertEquals(UserStatus.INACTIVE, updated.getStatus());

        when(userRepository.existsById("u-1")).thenReturn(true);
        userService.deleteUser("u-1");
        verify(userRepository).deleteById("u-1");

        when(userRepository.existsById("missing")).thenReturn(false);
        AppException ex = assertThrows(AppException.class, () -> userService.deleteUser("missing"));
        assertEquals(ErrorCode.USER_NOT_EXISTED, ex.getErrorCode());

        when(userRepository.findById("missing")).thenReturn(Optional.empty());
        assertThrows(AppException.class, () -> userService.getUser("missing"));
    }
}
