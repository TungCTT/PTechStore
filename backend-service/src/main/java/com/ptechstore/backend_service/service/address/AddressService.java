package com.ptechstore.backend_service.service.address;

import com.ptechstore.backend_service.common.type.PredefinedRole;
import com.ptechstore.backend_service.dto.request.AddressCreationRequest;
import com.ptechstore.backend_service.dto.request.AddressUpdateRequest;
import com.ptechstore.backend_service.dto.response.AddressResponse;
import com.ptechstore.backend_service.exception.AppException;
import com.ptechstore.backend_service.exception.ErrorCode;
import com.ptechstore.backend_service.model.Address;
import com.ptechstore.backend_service.model.User;
import com.ptechstore.backend_service.repository.AddressRepository;
import com.ptechstore.backend_service.repository.UserRepository;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AddressService implements IAddressService {
    AddressRepository addressRepository;
    UserRepository userRepository;

    @Override
    @Transactional
    public AddressResponse create(AddressCreationRequest request) {
        User targetUser = resolveTargetUser(request.getUserId());

        Address address = new Address();
        address.setUser(targetUser);
        address.setRecipientName(request.getRecipientName());
        address.setPhone(request.getPhone());
        address.setProvince(request.getProvince());
        address.setDistrict(request.getDistrict());
        address.setWard(request.getWard());
        address.setDetailAddress(request.getDetailAddress());
        boolean isDefault = Boolean.TRUE.equals(request.getIsDefault());
        address.setDefault(isDefault);

        if (isDefault)
            clearOtherDefaults(targetUser.getId(), null);

        return toResponse(addressRepository.save(address));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AddressResponse> getByUserId(String userId) {
        validateOwnerOrAdmin(userId);
        return addressRepository.findByUser_Id(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public AddressResponse getById(String id) {
        Address address = findAddress(id);
        validateOwnerOrAdmin(address.getUser().getId());
        return toResponse(address);
    }

    @Override
    @Transactional
    public AddressResponse update(String id, AddressUpdateRequest request) {
        Address address = findAddress(id);
        validateOwnerOrAdmin(address.getUser().getId());

        address.setRecipientName(request.getRecipientName());
        address.setPhone(request.getPhone());
        address.setProvince(request.getProvince());
        address.setDistrict(request.getDistrict());
        address.setWard(request.getWard());
        address.setDetailAddress(request.getDetailAddress());
        boolean isDefault = Boolean.TRUE.equals(request.getIsDefault());
        address.setDefault(isDefault);

        if (isDefault)
            clearOtherDefaults(address.getUser().getId(), id);

        return toResponse(addressRepository.save(address));
    }

    @Override
    @Transactional
    public void delete(String id) {
        Address address = findAddress(id);
        validateOwnerOrAdmin(address.getUser().getId());
        addressRepository.delete(address);
    }

    private User resolveTargetUser(String requestedUserId) {
        if (isCurrentUserAdmin() && StringUtils.hasText(requestedUserId)) {
            return userRepository.findById(requestedUserId)
                    .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        }

        User currentUser = getCurrentUser();
        if (StringUtils.hasText(requestedUserId) && !requestedUserId.equals(currentUser.getId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
        return currentUser;
    }

    private void validateOwnerOrAdmin(String ownerUserId) {
        if (isCurrentUserAdmin()) {
            return;
        }
        User currentUser = getCurrentUser();
        if (ownerUserId == null || !ownerUserId.equals(currentUser.getId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
    }

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !StringUtils.hasText(auth.getName())) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private boolean isCurrentUserAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) {
            return false;
        }
        return auth.getAuthorities().stream()
                .anyMatch(a -> ("ROLE_" + PredefinedRole.ADMIN_ROLE).equals(a.getAuthority())
                        || PredefinedRole.ADMIN_ROLE.equals(a.getAuthority()));
    }

    private Address findAddress(String id) {
        return addressRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.ADDRESS_NOT_EXISTED));
    }

    private void clearOtherDefaults(String userId, String excludeAddressId) {
        var addresses = addressRepository.findByUser_Id(userId);

        addresses.stream()
                .filter(a -> a.isDefault() && !a.getId().equals(excludeAddressId))
                .forEach(a -> {
                    a.setDefault(false);
                    addressRepository.save(a);
                });
    }

    private AddressResponse toResponse(Address address) {
        return AddressResponse.builder()
                .id(address.getId())
                .userId(address.getUser().getId())
                .recipientName(address.getRecipientName())
                .phone(address.getPhone())
                .province(address.getProvince())
                .district(address.getDistrict())
                .ward(address.getWard())
                .detailAddress(address.getDetailAddress())
                .isDefault(address.isDefault())
                .build();
    }
}
