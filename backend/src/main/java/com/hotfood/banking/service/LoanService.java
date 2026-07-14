package com.hotfood.banking.service;

import com.hotfood.banking.dto.request.LoanRequest;
import com.hotfood.banking.entity.Account;
import com.hotfood.banking.entity.Loan;
import com.hotfood.banking.entity.Transaction;
import com.hotfood.banking.exception.BusinessException;
import com.hotfood.banking.exception.InsufficientBalanceException;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.repository.AccountRepository;
import com.hotfood.banking.repository.LoanRepository;
import com.hotfood.banking.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class LoanService {

    private static final Map<String, BigDecimal> RATES = Map.of(
            "PERSONAL", new BigDecimal("11.5"),
            "HOME", new BigDecimal("8.5"),
            "CAR", new BigDecimal("9.5")
    );

    private final LoanRepository loanRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public record EmiResult(BigDecimal rate, BigDecimal emi, BigDecimal totalPayable, BigDecimal totalInterest) {}

    public EmiResult calculateEmi(String loanType, BigDecimal principal, int tenureMonths) {
        BigDecimal annualRate = RATES.getOrDefault(loanType, new BigDecimal("11.5"));
        double r = annualRate.doubleValue() / 12 / 100;
        double emiRaw = principal.doubleValue() * r * Math.pow(1 + r, tenureMonths) / (Math.pow(1 + r, tenureMonths) - 1);
        BigDecimal emi = BigDecimal.valueOf(emiRaw).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalPayable = emi.multiply(BigDecimal.valueOf(tenureMonths));
        BigDecimal totalInterest = totalPayable.subtract(principal);
        return new EmiResult(annualRate, emi, totalPayable, totalInterest);
    }

    public List<Loan> getLoans(Long userId) {
        return loanRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional
    public Loan applyForLoan(Long userId, LoanRequest request) {
        Account account = accountRepository.findByIdAndUserId(request.toAccountId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Disbursement account not found"));

        EmiResult emi = calculateEmi(request.loanType(), request.principalAmount(), request.tenureMonths());
        LocalDate disbursedDate = LocalDate.now();

        Loan loan = Loan.builder()
                .user(account.getUser())
                .loanType(request.loanType())
                .principalAmount(request.principalAmount())
                .interestRate(emi.rate())
                .tenureMonths(request.tenureMonths())
                .emiAmount(emi.emi())
                .outstandingBalance(request.principalAmount())
                .disbursedDate(disbursedDate)
                .nextEmiDate(disbursedDate.plusMonths(1))
                .status("ACTIVE")
                .build();
        loan = loanRepository.save(loan);

        BigDecimal newBalance = account.getBalance().add(request.principalAmount());
        account.setBalance(newBalance);
        accountRepository.save(account);

        Transaction txn = Transaction.builder()
                .txnRef(AccountService.generateTxnRef())
                .account(account)
                .txnType("CREDIT")
                .protocol("INTERNAL")
                .amount(request.principalAmount())
                .balanceAfter(newBalance)
                .payeeName(request.loanType() + " Loan Disbursement")
                .merchant("Loan Disbursement")
                .category("Loan")
                .remarks(request.loanType() + " loan disbursed for " + request.tenureMonths() + " months")
                .status("SUCCESS")
                .build();
        transactionRepository.save(txn);

        log.info("Loan disbursed: type={}, principal={}, tenure={}, user={}",
                request.loanType(), request.principalAmount(), request.tenureMonths(), userId);
        return loan;
    }

    @Transactional
    public Loan foreclose(Long loanId, Long userId, Long fromAccountId) {
        Loan loan = loanRepository.findByIdAndUserId(loanId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found"));
        if (!"ACTIVE".equals(loan.getStatus())) {
            throw new BusinessException("Loan is not active");
        }

        Account account = accountRepository.findByIdAndUserId(fromAccountId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Source account not found"));

        BigDecimal foreclosureCharge = loan.getOutstandingBalance().multiply(BigDecimal.valueOf(0.02)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalPayable = loan.getOutstandingBalance().add(foreclosureCharge);

        if (account.getBalance().compareTo(totalPayable) < 0) {
            throw new InsufficientBalanceException("Insufficient balance to foreclose this loan");
        }

        BigDecimal newBalance = account.getBalance().subtract(totalPayable);
        account.setBalance(newBalance);
        accountRepository.save(account);

        Transaction txn = Transaction.builder()
                .txnRef(AccountService.generateTxnRef())
                .account(account)
                .txnType("DEBIT")
                .protocol("INTERNAL")
                .amount(totalPayable)
                .balanceAfter(newBalance)
                .payeeName(loan.getLoanType() + " Loan Foreclosure")
                .merchant("Loan Foreclosure")
                .category("Loan")
                .remarks("Foreclosure charge: " + foreclosureCharge)
                .status("SUCCESS")
                .build();
        transactionRepository.save(txn);

        loan.setOutstandingBalance(BigDecimal.ZERO);
        loan.setStatus("FORECLOSED");
        loanRepository.save(loan);

        log.info("Loan foreclosed: loanId={}, totalPayable={}, charge={}", loanId, totalPayable, foreclosureCharge);
        return loan;
    }
}
