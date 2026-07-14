package com.hotfood.banking.service;

import com.hotfood.banking.dto.response.AdminSummaryResponse;
import com.hotfood.banking.entity.User;
import com.hotfood.banking.entity.UserStatus;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final LoanRepository loanRepository;
    private final CardRepository cardRepository;
    private final AuditLogRepository auditLogRepository;
    private final LoginHistoryRepository loginHistoryRepository;

    public AdminSummaryResponse getSummary() {
        LocalDateTime todayStart = LocalDateTime.now().toLocalDate().atStartOfDay();
        return new AdminSummaryResponse(
                userRepository.count(),
                userRepository.countByStatus(UserStatus.ACTIVE),
                userRepository.countByStatus(UserStatus.LOCKED),
                accountRepository.count(),
                transactionRepository.countByCreatedAtAfter(todayStart),
                loanRepository.count(),
                cardRepository.count(),
                loginHistoryRepository.countByStatusAndCreatedAtAfter("FAILED", LocalDateTime.now().minusHours(24))
        );
    }

    public Page<User> searchUsers(String query, Pageable pageable) {
        if (query == null || query.isBlank()) {
            return userRepository.findAll(pageable);
        }
        return userRepository.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(query, query, pageable);
    }

    @Transactional
    public User updateUserStatus(Long userId, String status) {
        User user = userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setStatus(UserStatus.valueOf(status));
        if (UserStatus.ACTIVE.name().equals(status)) {
            user.setFailedLoginAttempts(0);
        }
        log.info("Admin updated user {} status to {}", userId, status);
        return userRepository.save(user);
    }

    public Page<com.hotfood.banking.entity.Account> getAccounts(Pageable pageable) {
        return accountRepository.findAll(pageable);
    }

    public Page<com.hotfood.banking.entity.Transaction> getTransactions(Pageable pageable) {
        return transactionRepository.findAll(pageable);
    }

    public Page<com.hotfood.banking.entity.AuditLog> getAuditLogs(Pageable pageable) {
        return auditLogRepository.findAllByOrderByCreatedAtDesc(pageable);
    }

    public Page<com.hotfood.banking.entity.LoginHistory> getLoginHistory(String status, Pageable pageable) {
        return status == null
                ? loginHistoryRepository.findAllByOrderByCreatedAtDesc(pageable)
                : loginHistoryRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
    }
}
