package com.hotfood.banking.repository;

import com.hotfood.banking.entity.Beneficiary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BeneficiaryRepository extends JpaRepository<Beneficiary, Long> {
    List<Beneficiary> findByUserIdAndStatusOrderByIsFavoriteDescBeneficiaryNameAsc(Long userId, String status);
    Optional<Beneficiary> findByIdAndUserId(Long id, Long userId);
    List<Beneficiary> findByUserIdAndStatusAndBeneficiaryNameContainingIgnoreCase(Long userId, String status, String name);
}
