package com.ptechstore.backend_service.service.address;

import com.ptechstore.backend_service.dto.request.AddressCreationRequest;
import com.ptechstore.backend_service.dto.request.AddressUpdateRequest;
import com.ptechstore.backend_service.dto.response.AddressResponse;

import java.util.List;

public interface IAddressService {
    AddressResponse create(AddressCreationRequest request);
    List<AddressResponse> getByUserId(String userId);
    AddressResponse getById(String id);
    AddressResponse update(String id, AddressUpdateRequest request);
    void delete(String id);
}
