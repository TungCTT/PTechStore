package com.ptechstore.backend_service.service.address;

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
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AddressService implements IAddressService {
    AddressRepository addressRepository;
    UserRepository userRepository;

    @Override
    public AddressResponse create(AddressCreationRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Address address = new Address();
        address.setUser(user);
        address.setRecipientName(request.getRecipientName());
        address.setPhone(request.getPhone());
        address.setProvince(request.getProvince());
        address.setDistrict(request.getDistrict());
        address.setWard(request.getWard());
        address.setDetailAddress(request.getDetailAddress());
        address.setDefault(request.isDefault());

        if (request.isDefault())
            clearOtherDefaults(request.getUserId(), null);

        return toResponse(addressRepository.save(address));
    }

    @Override
    public List<AddressResponse> getByUserId(String userId) {
        return addressRepository.findByUser_Id(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public AddressResponse getById(String id) {
        return toResponse(findAddress(id));
    }

    @Override
    public AddressResponse update(String id, AddressUpdateRequest request) {
        Address address = findAddress(id);

        address.setRecipientName(request.getRecipientName());
        address.setPhone(request.getPhone());
        address.setProvince(request.getProvince());
        address.setDistrict(request.getDistrict());
        address.setWard(request.getWard());
        address.setDetailAddress(request.getDetailAddress());
        address.setDefault(request.isDefault());

        if (request.isDefault())
            clearOtherDefaults(address.getUser().getId(), id);

        return toResponse(addressRepository.save(address));
    }

    @Override
    public void delete(String id) {
        if (!addressRepository.existsById(id))
            throw new AppException(ErrorCode.ADDRESS_NOT_EXISTED);

        addressRepository.deleteById(id);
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
