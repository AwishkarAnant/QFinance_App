package com.hotfood.banking.scheduler;

import com.hotfood.banking.entity.Account;
import com.hotfood.banking.entity.AccountType;
import com.hotfood.banking.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Simulates a periodic interest-accrual sweep over savings accounts.
 * Runs every 60s so APM tools see steady background job activity.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class InterestCalculationJob {

    // Small per-run rate so demo balances don't blow up: ~0.01% per run.
    private static final BigDecimal INTEREST_RATE = new BigDecimal("0.0001");

    private final AccountRepository accountRepository;

    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void run() {
        long start = System.currentTimeMillis();
        log.info("InterestCalculationJob started");
        try {
            List<Account> savingsAccounts = accountRepository.findByAccountType(AccountType.SAVINGS);
            int updated = 0;
            for (Account account : savingsAccounts) {
                if (account.getBalance() == null) {
                    continue;
                }
                BigDecimal interest = account.getBalance().multiply(INTEREST_RATE).setScale(2, RoundingMode.HALF_UP);
                if (interest.compareTo(BigDecimal.ZERO) > 0) {
                    account.setBalance(account.getBalance().add(interest));
                    accountRepository.save(account);
                    updated++;
                }
            }
            long duration = System.currentTimeMillis() - start;
            log.info("InterestCalculationJob finished: accountsScanned={}, accountsUpdated={}, durationMs={}",
                    savingsAccounts.size(), updated, duration);
        } catch (Exception ex) {
            long duration = System.currentTimeMillis() - start;
            log.error("InterestCalculationJob failed after {}ms", duration, ex);
        }
    }
}
