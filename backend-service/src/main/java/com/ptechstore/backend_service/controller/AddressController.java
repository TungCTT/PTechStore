package com.ptechstore.backend_service.controller;

import com.ptechstore.backend_service.dto.custom.ApiResponse;
import com.ptechstore.backend_service.dto.request.AddressCreationRequest;
import com.ptechstore.backend_service.dto.request.AddressUpdateRequest;
import com.ptechstore.backend_service.dto.response.AddressResponse;
import com.ptechstore.backend_service.service.address.IAddressService;
import jakarta.validation.Valid;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/addresses")
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AddressController {
    IAddressService addressService;

    @PostMapping
    ApiResponse<AddressResponse> create(@RequestBody @Valid AddressCreationRequest request) {
        return ApiResponse.<AddressResponse>builder()
                .result(addressService.create(request))
                .build();
    }

    @GetMapping("/user/{userId}")
    ApiResponse<List<AddressResponse>> getByUserId(@PathVariable String userId) {
        return ApiResponse.<List<AddressResponse>>builder()
                .result(addressService.getByUserId(userId))
                .build();
    }

    @GetMapping("/{addressId}")
    ApiResponse<AddressResponse> getById(@PathVariable String addressId) {
        return ApiResponse.<AddressResponse>builder()
                .result(addressService.getById(addressId))
                .build();
    }

    @PutMapping("/{addressId}")
    ApiResponse<AddressResponse> update(@PathVariable String addressId,
                                        @RequestBody @Valid AddressUpdateRequest request) {
        return ApiResponse.<AddressResponse>builder()
                .result(addressService.update(addressId, request))
                .build();
    }

    @DeleteMapping("/{addressId}")
    ApiResponse<Void> delete(@PathVariable String addressId) {
        addressService.delete(addressId);
        return ApiResponse.<Void>builder().build();
    }
}
