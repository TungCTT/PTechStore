package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.RolePermissionRequest;
import com.ptechstore.backend_service.dto.request.RoleRequest;
import com.ptechstore.backend_service.dto.response.RoleResponse;
import com.ptechstore.backend_service.service.role.IRoleService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/roles")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@PreAuthorize("hasRole('ADMIN')")
public class RoleController {
    IRoleService roleService;

    @PostMapping
    ApiResponse<RoleResponse> create(@RequestBody @Valid RoleRequest request) {
        return ApiResponse.<RoleResponse>builder()
                .result(roleService.create(request))
                .build();
    }

    @GetMapping
    ApiResponse<List<RoleResponse>> getAll() {
        return ApiResponse.<List<RoleResponse>>builder()
                .result(roleService.getAll())
                .build();
    }

    @GetMapping("/{roleId}")
    ApiResponse<RoleResponse> getById(@PathVariable String roleId) {
        return ApiResponse.<RoleResponse>builder()
                .result(roleService.getById(roleId))
                .build();
    }

    @PostMapping("/{roleId}/permissions")
    ApiResponse<RoleResponse> assignPermissions(@PathVariable String roleId,
                                                @RequestBody @Valid RolePermissionRequest request) {
        return ApiResponse.<RoleResponse>builder()
                .result(roleService.assignPermissions(roleId, request.getPermissionIds()))
                .build();
    }

    @DeleteMapping("/{roleId}/permissions")
    ApiResponse<RoleResponse> removePermissions(@PathVariable String roleId,
                                                @RequestBody @Valid RolePermissionRequest request) {
        return ApiResponse.<RoleResponse>builder()
                .result(roleService.removePermissions(roleId, request.getPermissionIds()))
                .build();
    }

    @DeleteMapping("/{roleId}")
    ApiResponse<Void> delete(@PathVariable String roleId) {
        roleService.delete(roleId);
        return ApiResponse.<Void>builder().build();
    }
}
