package com.ptechstore.backend_service.repository;

import com.ptechstore.backend_service.model.Tier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TierRepository extends JpaRepository<Tier, String> {
    Optional<Tier> findByTierName(String tierName);
    boolean existsByTierName(String tierName);
    Optional<Tier> findFirstByMinPointsLessThanEqualOrderByMinPointsDesc(Integer points);
    Optional<Tier> findFirstByOrderByMinPointsAsc();
    List<Tier> findAllByOrderByMinPointsAsc();
}
