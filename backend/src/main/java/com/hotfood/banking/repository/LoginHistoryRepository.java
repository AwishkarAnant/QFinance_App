package com.hotfood.banking.repository;

import com.hotfood.banking.entity.LoginHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LoginHistoryRepository extends JpaRepository<LoginHistory, Long> {
    Page<LoginHistory> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<LoginHistory> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
    long countByStatusAndCreatedAtAfter(String status, java.time.LocalDateTime after);
}
