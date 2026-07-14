package com.hotfood.banking.repository;

import com.hotfood.banking.entity.Account;
import com.hotfood.banking.entity.AccountType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {
    List<Account> findByUserId(Long userId);
    Optional<Account> findByIdAndUserId(Long id, Long userId);
    Optional<Account> findByAccountNumber(String accountNumber);
    List<Account> findByAccountType(AccountType accountType);
}
