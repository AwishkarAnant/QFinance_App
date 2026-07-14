package com.hotfood.banking.service;

import com.hotfood.banking.entity.Account;
import com.hotfood.banking.entity.AccountType;
import com.hotfood.banking.entity.User;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Slf4j
@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;

    public Account createDefaultAccount(User user) {
        String accountNumber = "HFB" + String.format("%06d", user.getId()) + "01";
        Account account = Account.builder()
                .user(user)
                .accountNumber(accountNumber)
                .accountType(AccountType.SAVINGS)
                .ifsc("HFBK0000" + String.format("%03d", (user.getId() % 5) + 1))
                .branchName("Digital Branch")
                .balance(new BigDecimal("10000.00"))
                .currency("INR")
                .status("ACTIVE")
                .openedAt(LocalDateTime.now())
                .build();
        log.info("Provisioning default savings account {} for user {}", accountNumber, user.getEmail());
        return accountRepository.save(account);
    }

    public List<Account> getAccountsForUser(Long userId) {
        return accountRepository.findByUserId(userId);
    }

    public Account getAccountForUser(Long accountId, Long userId) {
        return accountRepository.findByIdAndUserId(accountId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
    }

    public static String generateTxnRef() {
        return "TXN" + System.currentTimeMillis() + ThreadLocalRandom.current().nextInt(100, 999);
    }
}
