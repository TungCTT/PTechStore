package com.ptechstore.backend_service.service.role;

import com.ptechstore.backend_service.dto.request.RoleRequest;
import com.ptechstore.backend_service.dto.response.RoleResponse;

import java.util.List;
import java.util.Set;

public interface IRoleService {
    RoleResponse create(RoleRequest request);
    List<RoleResponse> getAll();
    RoleResponse getById(String id);
    void delete(String id);
    RoleResponse assignPermissions(String roleId, Set<String> permissionIds);
    RoleResponse removePermissions(String roleId, Set<String> permissionIds);
}
