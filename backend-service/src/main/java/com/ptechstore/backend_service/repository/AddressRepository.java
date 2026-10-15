package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.Address;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AddressRepository extends JpaRepository<Address, String> {
    List<Address> findByUser_Id(String userId);
}
