package com.ptechstore.backend_service.service.user;

import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.common.type.UserStatus;
import com.ptechstore.backend_service.dto.request.PasswordCreationRequest;
import com.ptechstore.backend_service.dto.request.UserCreationRequest;
import com.ptechstore.backend_service.dto.request.UserUpdateRequest;
import com.ptechstore.backend_service.dto.response.PermissionResponse;
import com.ptechstore.backend_service.dto.response.RoleResponse;
import com.ptechstore.backend_service.dto.response.UserResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Role;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.producer.EmailProducer;
import com.ptechstore.backend_service.repository.RoleRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import com.ptechstore.backend_service.repository.UserTierRepository;
import com.ptechstore.backend_service.service.usertier.ILoyaltyPointService;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class UserService implements IUserService {
    UserRepository userRepository;
    RoleRepository roleRepository;
    UserTierRepository userTierRepository;
    PasswordEncoder passwordEncoder;
    EmailProducer emailProducer;
    ILoyaltyPointService loyaltyPointService;

    @Override
    public UserResponse createUser(UserCreationRequest request) {
        if (userRepository.existsByEmail(request.getEmail()))
            throw new AppException(ErrorCode.USER_EXISTED);

        if (StringUtils.hasText(request.getPhone()) && userRepository.existsByPhone(request.getPhone()))
            throw new AppException(ErrorCode.PHONE_EXISTED);

        User user = new User();
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setAvatarUrl(request.getAvatarUrl());
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        Set<Role> roles = new HashSet<>();
        roleRepository.findByName(PredefinedRole.USER_ROLE).ifPresent(roles::add);
        user.setRoles(roles);

        User savedUser = userRepository.save(user);
        loyaltyPointService.ensureUserTierInitialized(savedUser);
        emailProducer.sendWelcomeEmailEvent(savedUser.getEmail(), savedUser.getFullName());

        return toResponse(savedUser);
    }

    @Override
    public void createPassword(PasswordCreationRequest request) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        if (StringUtils.hasText(user.getPassword()))
            throw new AppException(ErrorCode.PASSWORD_EXISTED);

        user.setPassword(passwordEncoder.encode(request.getPassword()));
        userRepository.save(user);
    }

    @Override
    public List<UserResponse> getUsers() {
        return userRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public UserResponse getUser(String id) {
        return toResponse(findUser(id));
    }

    @Override
    public UserResponse getMyInfo() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        var userResponse = toResponse(user);
        userResponse.setNoPassword(!StringUtils.hasText(user.getPassword()));

        return userResponse;
    }

    @Override
    public UserResponse updateMyInfo(UserUpdateRequest request) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        if (StringUtils.hasText(request.getFullName()))
            user.setFullName(request.getFullName());

        if (StringUtils.hasText(request.getPhone())) {
            if (userRepository.existsByPhoneAndIdNot(request.getPhone(), user.getId()))
                throw new AppException(ErrorCode.PHONE_EXISTED);
            user.setPhone(request.getPhone());
        }

        if (StringUtils.hasText(request.getAvatarUrl()))
            user.setAvatarUrl(request.getAvatarUrl());

        if (StringUtils.hasText(request.getPassword()))
            user.setPassword(passwordEncoder.encode(request.getPassword()));

        var userResponse = toResponse(userRepository.save(user));
        userResponse.setNoPassword(!StringUtils.hasText(user.getPassword()));
        return userResponse;
    }

    @Override
    public UserResponse updateUser(String id, UserUpdateRequest request) {
        User user = findUser(id);

        if (StringUtils.hasText(request.getFullName()))
            user.setFullName(request.getFullName());

        if (StringUtils.hasText(request.getPhone()))
            user.setPhone(request.getPhone());

        if (StringUtils.hasText(request.getAvatarUrl()))
            user.setAvatarUrl(request.getAvatarUrl());

        if (request.getStatus() != null)
            user.setStatus(request.getStatus());

        if (StringUtils.hasText(request.getPassword()))
            user.setPassword(passwordEncoder.encode(request.getPassword()));

        if (!CollectionUtils.isEmpty(request.getRoleIds()))
            user.setRoles(new HashSet<>(roleRepository.findAllById(request.getRoleIds())));

        return toResponse(userRepository.save(user));
    }

    @Override
    public void deleteUser(String id) {
        User user = findUser(id);
        user.setStatus(UserStatus.INACTIVE);
        userRepository.save(user);
    }

    private User findUser(String id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private UserResponse toResponse(User user) {
        Set<RoleResponse> roles = user.getRoles() == null
                ? new HashSet<>()
                : user.getRoles().stream()
                        .map(role -> RoleResponse.builder()
                                .id(role.getId())
                                .name(role.getName())
                                .permissions(role.getPermissions() == null
                                        ? new HashSet<>()
                                        : role.getPermissions().stream()
                                                .map(permission -> PermissionResponse.builder()
                                                        .id(permission.getId())
                                                        .name(permission.getName())
                                                        .build())
                                                .collect(Collectors.toSet()))
                                .build())
                        .collect(Collectors.toSet());

        var userTier = userTierRepository.findByUser_Id(user.getId()).orElse(null);

        return UserResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .status(user.getStatus())
                .roles(roles)
                .tierName(userTier == null ? null : userTier.getTier().getTierName())
                .points(userTier == null ? null : userTier.getPoints())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}
