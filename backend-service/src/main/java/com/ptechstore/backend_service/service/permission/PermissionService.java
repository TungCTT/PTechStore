package com.ptechstore.backend_service.service.permission;

import com.ptechstore.backend_service.dto.request.PermissionRequest;
import com.ptechstore.backend_service.dto.response.PermissionResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Permission;
import com.ptechstore.backend_service.repository.PermissionRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PermissionService implements IPermissionService {
    PermissionRepository permissionRepository;

    @Override
    public PermissionResponse create(PermissionRequest request) {
        if (permissionRepository.existsByName(request.getName()))
            throw new AppException(ErrorCode.PERMISSION_EXISTED);

        Permission permission = new Permission();
        permission.setName(request.getName());

        return toResponse(permissionRepository.save(permission));
    }

    @Override
    public List<PermissionResponse> getAll() {
        return permissionRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public PermissionResponse getById(String id) {
        return toResponse(permissionRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.PERMISSION_NOT_EXISTED)));
    }

    @Override
    public void delete(String id) {
        if (!permissionRepository.existsById(id))
            throw new AppException(ErrorCode.PERMISSION_NOT_EXISTED);

        permissionRepository.deleteById(id);
    }

    private PermissionResponse toResponse(Permission permission) {
        return PermissionResponse.builder()
                .id(permission.getId())
                .name(permission.getName())
                .build();
    }
}
