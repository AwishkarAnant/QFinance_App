package com.hotfood.banking.repository;

import com.hotfood.banking.entity.CardTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CardTransactionRepository extends JpaRepository<CardTransaction, Long> {
    List<CardTransaction> findTop20ByCardIdOrderByCreatedAtDesc(Long cardId);
}
