package com.hotfood.banking.service;

import com.hotfood.banking.dto.request.TransferRequest;
import com.hotfood.banking.dto.response.TransferResponse;
import com.hotfood.banking.entity.Account;
import com.hotfood.banking.entity.Beneficiary;
import com.hotfood.banking.entity.Transaction;
import com.hotfood.banking.exception.BusinessException;
import com.hotfood.banking.exception.InsufficientBalanceException;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.repository.AccountRepository;
import com.hotfood.banking.repository.BeneficiaryRepository;
import com.hotfood.banking.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Slf4j
@Service
@RequiredArgsConstructor
public class TransferService {

    private final AccountRepository accountRepository;
    private final BeneficiaryRepository beneficiaryRepository;
    private final TransactionRepository transactionRepository;
    private final NotificationService notificationService;

    @Transactional
    public TransferResponse transfer(Long userId, TransferRequest request) {
        Account account = accountRepository.findByIdAndUserId(request.fromAccountId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Source account not found"));

        if (!"ACTIVE".equals(account.getStatus())) {
            throw new BusinessException("Source account is not active");
        }

        if (account.getBalance().compareTo(request.amount()) < 0) {
            log.warn("Insufficient balance for transfer: account={}, balance={}, requested={}",
                    account.getAccountNumber(), account.getBalance(), request.amount());
            throw new InsufficientBalanceException("Insufficient balance to complete this transfer");
        }

        Beneficiary beneficiary = null;
        String payeeName = request.payeeName();
        if (request.beneficiaryId() != null) {
            beneficiary = beneficiaryRepository.findByIdAndUserId(request.beneficiaryId(), userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Beneficiary not found"));
            payeeName = beneficiary.getBeneficiaryName();
        }
        if (payeeName == null || payeeName.isBlank()) {
            throw new BusinessException("Payee details are required");
        }

        BigDecimal newBalance = account.getBalance().subtract(request.amount());
        account.setBalance(newBalance);
        accountRepository.save(account);

        String txnRef = AccountService.generateTxnRef();
        Transaction transaction = Transaction.builder()
                .txnRef(txnRef)
                .account(account)
                .beneficiary(beneficiary)
                .txnType("DEBIT")
                .protocol(request.protocol())
                .amount(request.amount())
                .balanceAfter(newBalance)
                .payeeName(payeeName)
                .merchant(payeeName)
                .category("Transfer")
                .remarks(request.remarks())
                .status("SUCCESS")
                .build();
        transactionRepository.save(transaction);

        log.info("Transfer completed: txnRef={}, account={}, amount={}, protocol={}",
                txnRef, account.getAccountNumber(), request.amount(), request.protocol());

        notificationService.createNotification(account.getUser(), "Money Sent",
                String.format("₹%s sent to %s via %s. Ref: %s", request.amount(), payeeName, request.protocol(), txnRef),
                "TRANSACTION");

        return new TransferResponse(txnRef, "SUCCESS", request.amount(), newBalance, payeeName, request.protocol(),
                transaction.getCreatedAt());
    }
}
