package com.ptechstore.backend_service.service.user;

import com.ptechstore.backend_service.dto.request.PasswordCreationRequest;
import com.ptechstore.backend_service.dto.request.UserCreationRequest;
import com.ptechstore.backend_service.dto.request.UserUpdateRequest;
import com.ptechstore.backend_service.dto.response.UserResponse;

import java.util.List;

public interface IUserService {
    UserResponse createUser(UserCreationRequest request);
    void createPassword(PasswordCreationRequest request);
    List<UserResponse> getUsers();
    UserResponse getUser(String id);
    UserResponse getMyInfo();
    UserResponse updateMyInfo(UserUpdateRequest request);
    UserResponse updateUser(String id, UserUpdateRequest request);
    void deleteUser(String id);
}
