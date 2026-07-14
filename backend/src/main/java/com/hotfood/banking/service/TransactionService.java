package com.hotfood.banking.service;

import com.hotfood.banking.entity.Transaction;
import com.hotfood.banking.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;

    public Page<Transaction> search(Long userId, String txnType, String category, String status,
                                      LocalDateTime from, LocalDateTime to, String search, Pageable pageable) {
        return transactionRepository.search(userId, txnType, category, status, from, to, search, pageable);
    }
}
