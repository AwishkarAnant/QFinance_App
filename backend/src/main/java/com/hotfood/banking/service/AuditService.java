package com.hotfood.banking.service;

import com.hotfood.banking.entity.AuditLog;
import com.hotfood.banking.entity.LoginHistory;
import com.hotfood.banking.entity.User;
import com.hotfood.banking.repository.AuditLogRepository;
import com.hotfood.banking.repository.LoginHistoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final LoginHistoryRepository loginHistoryRepository;

    @Async
    public void recordAction(User user, String action, String entityName, String entityId, String details, String ip) {
        AuditLog log = AuditLog.builder()
                .user(user)
                .action(action)
                .entityName(entityName)
                .entityId(entityId)
                .details(details)
                .ipAddress(ip)
                .build();
        auditLogRepository.save(log);
    }

    @Async
    public void recordLogin(User user, String emailAttempted, String ip, String device, String status, String failureReason) {
        LoginHistory history = LoginHistory.builder()
                .user(user)
                .emailAttempted(emailAttempted)
                .ipAddress(ip)
                .deviceInfo(device)
                .status(status)
                .failureReason(failureReason)
                .build();
        loginHistoryRepository.save(history);
    }
}
