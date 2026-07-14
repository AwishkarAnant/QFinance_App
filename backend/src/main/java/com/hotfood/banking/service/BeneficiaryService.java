package com.hotfood.banking.service;

import com.hotfood.banking.dto.request.BeneficiaryRequest;
import com.hotfood.banking.entity.Beneficiary;
import com.hotfood.banking.entity.User;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.repository.BeneficiaryRepository;
import com.hotfood.banking.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class BeneficiaryService {

    private final BeneficiaryRepository beneficiaryRepository;
    private final UserRepository userRepository;

    public List<Beneficiary> getBeneficiaries(Long userId) {
        return beneficiaryRepository.findByUserIdAndStatusOrderByIsFavoriteDescBeneficiaryNameAsc(userId, "ACTIVE");
    }

    public List<Beneficiary> search(Long userId, String query) {
        return beneficiaryRepository.findByUserIdAndStatusAndBeneficiaryNameContainingIgnoreCase(userId, "ACTIVE", query);
    }

    @Transactional
    public Beneficiary addBeneficiary(Long userId, BeneficiaryRequest request) {
        User user = userRepository.getReferenceById(userId);
        Beneficiary beneficiary = Beneficiary.builder()
                .user(user)
                .nickname(request.nickname())
                .beneficiaryName(request.beneficiaryName())
                .accountNumber(request.accountNumber())
                .ifsc(request.ifsc().toUpperCase())
                .bankName(request.bankName())
                .isFavorite(false)
                .status("ACTIVE")
                .build();
        log.info("Adding beneficiary {} for user {}", request.beneficiaryName(), userId);
        return beneficiaryRepository.save(beneficiary);
    }

    @Transactional
    public Beneficiary updateBeneficiary(Long id, Long userId, BeneficiaryRequest request) {
        Beneficiary beneficiary = getOwned(id, userId);
        beneficiary.setNickname(request.nickname());
        beneficiary.setBeneficiaryName(request.beneficiaryName());
        beneficiary.setAccountNumber(request.accountNumber());
        beneficiary.setIfsc(request.ifsc().toUpperCase());
        beneficiary.setBankName(request.bankName());
        return beneficiaryRepository.save(beneficiary);
    }

    @Transactional
    public void deleteBeneficiary(Long id, Long userId) {
        Beneficiary beneficiary = getOwned(id, userId);
        beneficiary.setStatus("REMOVED");
        beneficiaryRepository.save(beneficiary);
        log.info("Removed beneficiary {} for user {}", id, userId);
    }

    @Transactional
    public Beneficiary toggleFavorite(Long id, Long userId) {
        Beneficiary beneficiary = getOwned(id, userId);
        beneficiary.setIsFavorite(!Boolean.TRUE.equals(beneficiary.getIsFavorite()));
        return beneficiaryRepository.save(beneficiary);
    }

    private Beneficiary getOwned(Long id, Long userId) {
        return beneficiaryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Beneficiary not found"));
    }
}
