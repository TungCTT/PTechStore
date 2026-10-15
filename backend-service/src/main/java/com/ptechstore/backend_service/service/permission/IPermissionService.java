package com.ptechstore.backend_service.service.permission;

import com.ptechstore.backend_service.dto.request.PermissionRequest;
import com.ptechstore.backend_service.dto.response.PermissionResponse;

import java.util.List;

public interface IPermissionService {
    PermissionResponse create(PermissionRequest request);
    List<PermissionResponse> getAll();
    PermissionResponse getById(String id);
    void delete(String id);
}
