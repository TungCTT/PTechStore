package com.ptechstore.backend_service.service.address;

import com.ptechstore.backend_service.dto.request.AddressCreationRequest;
import com.ptechstore.backend_service.dto.request.AddressUpdateRequest;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AddressRequestSerializationTest {

    private final JsonMapper jsonMapper = JsonMapper.builder().build();

    @Test
    void deserializeAddressCreationRequestWithDefaultKey() {
        String json = """
                {
                  "userId": "user-1",
                  "recipientName": "Nguyen Van A",
                  "phone": "0188988888",
                  "province": "Ha Noi",
                  "district": "Ha Dong",
                  "ward": "Mo Lao",
                  "detailAddress": "99 Nguyen Van Troi",
                  "default": true
                }
                """;
        AddressCreationRequest req = jsonMapper.readValue(json, AddressCreationRequest.class);
        assertTrue(Boolean.TRUE.equals(req.getIsDefault()));
    }

    @Test
    void deserializeAddressCreationRequestWithIsDefaultAliasAndOmitted() {
        String withAlias = """
                {
                  "userId": "user-1",
                  "recipientName": "Nguyen Van A",
                  "phone": "0188988888",
                  "province": "Ha Noi",
                  "district": "Ha Dong",
                  "ward": "Mo Lao",
                  "detailAddress": "99 Nguyen Van Troi",
                  "isDefault": true
                }
                """;
        AddressCreationRequest reqAlias = jsonMapper.readValue(withAlias, AddressCreationRequest.class);
        assertTrue(Boolean.TRUE.equals(reqAlias.getIsDefault()));

        AddressCreationRequest reqOmitted = jsonMapper.readValue("{}", AddressCreationRequest.class);
        assertNull(reqOmitted.getIsDefault());
    }

    @Test
    void deserializeAddressUpdateRequestWithDefaultAndIsDefault() {
        String withDefault = """
                {
                  "recipientName": "Nguyen Van A",
                  "phone": "0188988888",
                  "province": "Ha Noi",
                  "district": "Ha Dong",
                  "ward": "Mo Lao",
                  "detailAddress": "99 Nguyen Van Troi",
                  "default": true
                }
                """;
        AddressUpdateRequest reqDefault = jsonMapper.readValue(withDefault, AddressUpdateRequest.class);
        assertTrue(Boolean.TRUE.equals(reqDefault.getIsDefault()));

        String withAlias = """
                {
                  "recipientName": "Nguyen Van A",
                  "isDefault": true
                }
                """;
        AddressUpdateRequest reqAlias = jsonMapper.readValue(withAlias, AddressUpdateRequest.class);
        assertTrue(Boolean.TRUE.equals(reqAlias.getIsDefault()));

        AddressUpdateRequest reqOmitted = jsonMapper.readValue("{}", AddressUpdateRequest.class);
        assertNull(reqOmitted.getIsDefault());
    }
}
