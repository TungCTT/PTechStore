package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.UserTier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserTierRepository extends JpaRepository<UserTier, String> {
    Optional<UserTier> findByUser_Id(String userId);
    boolean existsByUser_Id(String userId);
}
