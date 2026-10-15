package com.ptechstore.backend_service.service.role;

import com.ptechstore.backend_service.dto.request.RoleRequest;
import com.ptechstore.backend_service.dto.response.PermissionResponse;
import com.ptechstore.backend_service.dto.response.RoleResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Permission;
import com.ptechstore.backend_service.model.Role;
import com.ptechstore.backend_service.repository.PermissionRepository;
import com.ptechstore.backend_service.repository.RoleRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RoleService implements IRoleService {
    RoleRepository roleRepository;
    PermissionRepository permissionRepository;

    @Override
    public RoleResponse create(RoleRequest request) {
        if (roleRepository.existsByName(request.getName()))
            throw new AppException(ErrorCode.ROLE_EXISTED);

        Role role = new Role();
        role.setName(request.getName());
        role.setPermissions(resolvePermissions(request.getPermissionIds()));

        return toResponse(roleRepository.save(role));
    }

    @Override
    public List<RoleResponse> getAll() {
        return roleRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public RoleResponse getById(String id) {
        return toResponse(findRole(id));
    }

    @Override
    public void delete(String id) {
        if (!roleRepository.existsById(id))
            throw new AppException(ErrorCode.ROLE_NOT_EXISTED);

        roleRepository.deleteById(id);
    }

    @Override
    public RoleResponse assignPermissions(String roleId, Set<String> permissionIds) {
        Role role = findRole(roleId);
        role.getPermissions().addAll(resolvePermissions(permissionIds));

        return toResponse(roleRepository.save(role));
    }

    @Override
    public RoleResponse removePermissions(String roleId, Set<String> permissionIds) {
        Role role = findRole(roleId);
        role.getPermissions().removeIf(permission -> permissionIds.contains(permission.getId()));

        return toResponse(roleRepository.save(role));
    }

    private Role findRole(String id) {
        return roleRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_EXISTED));
    }

    private Set<Permission> resolvePermissions(Set<String> permissionIds) {
        if (CollectionUtils.isEmpty(permissionIds))
            return new HashSet<>();

        return new HashSet<>(permissionRepository.findAllById(permissionIds));
    }

    private RoleResponse toResponse(Role role) {
        Set<PermissionResponse> permissions = role.getPermissions() == null
                ? new HashSet<>()
                : role.getPermissions().stream()
                        .map(permission -> PermissionResponse.builder()
                                .id(permission.getId())
                                .name(permission.getName())
                                .build())
                        .collect(Collectors.toSet());

        return RoleResponse.builder()
                .id(role.getId())
                .name(role.getName())
                .permissions(permissions)
                .build();
    }
}
