package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.UserTier;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserTierRepository extends JpaRepository<UserTier, String> {
    Optional<UserTier> findByUser_Id(String userId);
    boolean existsByUser_Id(String userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ut FROM UserTier ut WHERE ut.user.id = :userId")
    Optional<UserTier> findByUserIdForUpdate(@Param("userId") String userId);
}
