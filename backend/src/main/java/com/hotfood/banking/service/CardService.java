package com.hotfood.banking.service;

import com.hotfood.banking.dto.request.PayBillRequest;
import com.hotfood.banking.entity.Account;
import com.hotfood.banking.entity.Card;
import com.hotfood.banking.entity.Transaction;
import com.hotfood.banking.exception.BusinessException;
import com.hotfood.banking.exception.InsufficientBalanceException;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.repository.AccountRepository;
import com.hotfood.banking.repository.CardRepository;
import com.hotfood.banking.repository.CardTransactionRepository;
import com.hotfood.banking.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class CardService {

    private final CardRepository cardRepository;
    private final CardTransactionRepository cardTransactionRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    public List<Card> getCards(Long userId) {
        return cardRepository.findByUserId(userId);
    }

    public List<com.hotfood.banking.entity.CardTransaction> getRecentPurchases(Long cardId, Long userId) {
        getOwnedCard(cardId, userId);
        return cardTransactionRepository.findTop20ByCardIdOrderByCreatedAtDesc(cardId);
    }

    @Transactional
    public Card payBill(Long cardId, Long userId, PayBillRequest request) {
        Card card = getOwnedCard(cardId, userId);
        Account account = accountRepository.findByIdAndUserId(request.fromAccountId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Source account not found"));

        if (account.getBalance().compareTo(request.amount()) < 0) {
            throw new InsufficientBalanceException("Insufficient balance to pay credit card bill");
        }
        if (request.amount().compareTo(card.getOutstanding()) > 0) {
            throw new BusinessException("Payment amount exceeds outstanding balance");
        }

        BigDecimal newBalance = account.getBalance().subtract(request.amount());
        account.setBalance(newBalance);
        accountRepository.save(account);

        BigDecimal newOutstanding = card.getOutstanding().subtract(request.amount());
        card.setOutstanding(newOutstanding);
        card.setMinimumDue(newOutstanding.multiply(BigDecimal.valueOf(0.05)).setScale(2, RoundingMode.HALF_UP));
        card.setRewardPoints(card.getRewardPoints() + request.amount().divide(BigDecimal.valueOf(100), 0, RoundingMode.DOWN).intValue());
        cardRepository.save(card);

        Transaction txn = Transaction.builder()
                .txnRef(AccountService.generateTxnRef())
                .account(account)
                .txnType("DEBIT")
                .protocol("INTERNAL")
                .amount(request.amount())
                .balanceAfter(newBalance)
                .payeeName("Credit Card Bill Payment")
                .merchant(card.getCardVariant() + " Card")
                .category("Bill Payment")
                .remarks("Credit card bill payment for " + card.getCardNumberMasked())
                .status("SUCCESS")
                .build();
        transactionRepository.save(txn);

        log.info("Credit card bill paid: cardId={}, amount={}, newOutstanding={}", cardId, request.amount(), newOutstanding);
        return card;
    }

    private Card getOwnedCard(Long cardId, Long userId) {
        return cardRepository.findByIdAndUserId(cardId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Card not found"));
    }
}
