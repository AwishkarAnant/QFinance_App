package com.hotfood.banking.repository;

import com.hotfood.banking.entity.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    List<Transaction> findTop5ByAccount_User_IdOrderByCreatedAtDesc(Long userId);

    @Query("""
        SELECT t FROM Transaction t WHERE t.account.user.id = :userId
        AND (:txnType IS NULL OR t.txnType = :txnType)
        AND (:category IS NULL OR t.category = :category)
        AND (:status IS NULL OR t.status = :status)
        AND (:from IS NULL OR t.createdAt >= :from)
        AND (:to IS NULL OR t.createdAt <= :to)
        AND (:search IS NULL OR LOWER(t.merchant) LIKE LOWER(CONCAT('%', :search, '%'))
             OR LOWER(t.remarks) LIKE LOWER(CONCAT('%', :search, '%'))
             OR LOWER(t.txnRef) LIKE LOWER(CONCAT('%', :search, '%')))
        """)
    Page<Transaction> search(@Param("userId") Long userId,
                              @Param("txnType") String txnType,
                              @Param("category") String category,
                              @Param("status") String status,
                              @Param("from") LocalDateTime from,
                              @Param("to") LocalDateTime to,
                              @Param("search") String search,
                              Pageable pageable);

    @Query("SELECT COALESCE(SUM(t.amount),0) FROM Transaction t WHERE t.account.user.id = :userId AND t.txnType = :type AND t.status = 'SUCCESS' AND t.createdAt >= :from")
    BigDecimal sumByUserAndTypeSince(@Param("userId") Long userId, @Param("type") String type, @Param("from") LocalDateTime from);

    @Query("SELECT t.category AS category, COALESCE(SUM(t.amount),0) AS total FROM Transaction t WHERE t.account.user.id = :userId AND t.txnType = 'DEBIT' AND t.status = 'SUCCESS' AND t.createdAt >= :from GROUP BY t.category")
    List<CategoryTotal> categoryBreakdown(@Param("userId") Long userId, @Param("from") LocalDateTime from);

    long countByCreatedAtAfter(LocalDateTime after);

    long countByCreatedAtBefore(LocalDateTime before);

    interface CategoryTotal {
        String getCategory();
        BigDecimal getTotal();
    }
}
