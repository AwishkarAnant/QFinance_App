package com.hotfood.banking.service;

import com.hotfood.banking.dto.request.InvestmentRequest;
import com.hotfood.banking.entity.Account;
import com.hotfood.banking.entity.Investment;
import com.hotfood.banking.entity.Transaction;
import com.hotfood.banking.entity.User;
import com.hotfood.banking.exception.InsufficientBalanceException;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.repository.AccountRepository;
import com.hotfood.banking.repository.InvestmentRepository;
import com.hotfood.banking.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class InvestmentService {

    private static final BigDecimal INTEREST_RATE = new BigDecimal("7.5");

    private final InvestmentRepository investmentRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public record CalculatorResult(BigDecimal maturityAmount, BigDecimal interestEarned, BigDecimal taxDeducted) {}

    public CalculatorResult calculate(String type, BigDecimal principal, int tenureMonths) {
        BigDecimal interest;
        BigDecimal maturity;
        if ("FD".equals(type)) {
            interest = principal.multiply(INTEREST_RATE).multiply(BigDecimal.valueOf(tenureMonths))
                    .divide(BigDecimal.valueOf(1200), 2, RoundingMode.HALF_UP);
            maturity = principal.add(interest);
        } else {
            interest = principal.multiply(BigDecimal.valueOf(tenureMonths)).multiply(INTEREST_RATE)
                    .multiply(BigDecimal.valueOf(tenureMonths + 1))
                    .divide(BigDecimal.valueOf(2400), 2, RoundingMode.HALF_UP);
            maturity = principal.multiply(BigDecimal.valueOf(tenureMonths)).add(interest);
        }
        BigDecimal tax = interest.multiply(BigDecimal.valueOf(0.1)).setScale(2, RoundingMode.HALF_UP);
        return new CalculatorResult(maturity, interest, tax);
    }

    public List<Investment> getInvestments(Long userId, String type) {
        return type == null
                ? investmentRepository.findByUserIdOrderByCreatedAtDesc(userId)
                : investmentRepository.findByUserIdAndInvestmentTypeOrderByCreatedAtDesc(userId, type);
    }

    @Transactional
    public Investment book(Long userId, InvestmentRequest request) {
        Account account = accountRepository.findByIdAndUserId(request.fromAccountId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Source account not found"));

        if (account.getBalance().compareTo(request.principalAmount()) < 0) {
            throw new InsufficientBalanceException("Insufficient balance to book this investment");
        }

        CalculatorResult calc = calculate(request.investmentType(), request.principalAmount(), request.tenureMonths());
        LocalDate startDate = LocalDate.now();

        User user = account.getUser();
        Investment investment = Investment.builder()
                .user(user)
                .investmentType(request.investmentType())
                .principalAmount(request.principalAmount())
                .interestRate(INTEREST_RATE)
                .tenureMonths(request.tenureMonths())
                .maturityAmount(calc.maturityAmount())
                .interestEarned(calc.interestEarned())
                .taxDeducted(calc.taxDeducted())
                .startDate(startDate)
                .maturityDate(startDate.plusMonths(request.tenureMonths()))
                .status("ACTIVE")
                .build();
        investment = investmentRepository.save(investment);

        BigDecimal newBalance = account.getBalance().subtract(request.principalAmount());
        account.setBalance(newBalance);
        accountRepository.save(account);

        Transaction txn = Transaction.builder()
                .txnRef(AccountService.generateTxnRef())
                .account(account)
                .txnType("DEBIT")
                .protocol("INTERNAL")
                .amount(request.principalAmount())
                .balanceAfter(newBalance)
                .payeeName(request.investmentType() + " Booking")
                .merchant(request.investmentType() + " Investment")
                .category("Investment")
                .remarks(request.investmentType() + " booked for " + request.tenureMonths() + " months")
                .status("SUCCESS")
                .build();
        transactionRepository.save(txn);

        log.info("Investment booked: type={}, principal={}, tenure={}, user={}",
                request.investmentType(), request.principalAmount(), request.tenureMonths(), userId);
        return investment;
    }
}
