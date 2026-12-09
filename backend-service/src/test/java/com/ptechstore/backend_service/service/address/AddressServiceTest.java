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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AddressServiceTest {

    @Mock
    private AddressRepository addressRepository;
    @Mock
    private UserRepository userRepository;

    private AddressService addressService;

    @BeforeEach
    void setUp() {
        addressService = new AddressService(addressRepository, userRepository);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("customer@ptechstore.com", null, List.of())
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private User buildUser(String id, String email) {
        User u = new User();
        u.setId(id);
        u.setEmail(email);
        return u;
    }

    private Address buildAddress(String id, User user, boolean isDefault) {
        Address a = new Address();
        a.setId(id);
        a.setUser(user);
        a.setRecipientName("Nguyen Van A");
        a.setPhone("0912345678");
        a.setProvince("Ha Noi");
        a.setDistrict("Ha Dong");
        a.setWard("Mo Lao");
        a.setDetailAddress("99 Nguyen Van Troi");
        a.setDefault(isDefault);
        return a;
    }

    @Test
    void create_asDefault_clearsPreviousDefaultAddress() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Address oldDefault = buildAddress("addr-old", user, true);

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(addressRepository.findByUser_Id("user-1")).thenReturn(List.of(oldDefault));
        when(addressRepository.save(any(Address.class))).thenAnswer(inv -> {
            Address a = inv.getArgument(0);
            if (a.getId() == null) a.setId("addr-new");
            return a;
        });

        AddressCreationRequest req = AddressCreationRequest.builder()
                .userId("user-1")
                .recipientName("Nguyen Van A")
                .phone("0912345678")
                .province("Ha Noi")
                .district("Ha Dong")
                .ward("Mo Lao")
                .detailAddress("99 Nguyen Van Troi")
                .isDefault(true)
                .build();

        AddressResponse res = addressService.create(req);

        assertEquals("addr-new", res.getId());
        assertTrue(res.isDefault());
        assertFalse(oldDefault.isDefault());
    }

    @Test
    void create_forAnotherUserAsNonAdmin_throwsUnauthorized() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));

        AddressCreationRequest req = AddressCreationRequest.builder()
                .userId("user-2")
                .recipientName("Other")
                .phone("0912345678")
                .province("Ha Noi")
                .district("Ha Dong")
                .ward("Mo Lao")
                .detailAddress("123")
                .isDefault(false)
                .build();

        AppException ex = assertThrows(AppException.class, () -> addressService.create(req));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void getByUserId_getById_update_andDelete_workForOwner() {
        User user = buildUser("user-1", "customer@ptechstore.com");
        Address addr = buildAddress("addr-1", user, false);

        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(addressRepository.findByUser_Id("user-1")).thenReturn(List.of(addr));
        when(addressRepository.findById("addr-1")).thenReturn(Optional.of(addr));
        when(addressRepository.save(any(Address.class))).thenAnswer(inv -> inv.getArgument(0));

        assertEquals(1, addressService.getByUserId("user-1").size());
        assertEquals("addr-1", addressService.getById("addr-1").getId());

        AddressResponse updated = addressService.update("addr-1", AddressUpdateRequest.builder()
                .recipientName("Nguyen Van B")
                .phone("0987654321")
                .province("Ha Noi")
                .district("Cau Giay")
                .ward("Dich Vong")
                .detailAddress("10 Xuan Thuy")
                .isDefault(true)
                .build());
        assertEquals("Nguyen Van B", updated.getRecipientName());
        assertTrue(updated.isDefault());

        addressService.delete("addr-1");
        verify(addressRepository).delete(addr);
    }

    @Test
    void delete_whenOwnedByAnotherUser_throwsUnauthorized() {
        User currentUser = buildUser("user-1", "customer@ptechstore.com");
        User otherUser = buildUser("user-2", "other@ptechstore.com");
        Address otherAddr = buildAddress("addr-other", otherUser, false);

        when(userRepository.findByEmail(currentUser.getEmail())).thenReturn(Optional.of(currentUser));
        when(addressRepository.findById("addr-other")).thenReturn(Optional.of(otherAddr));

        AppException ex = assertThrows(AppException.class, () -> addressService.delete("addr-other"));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }
}
