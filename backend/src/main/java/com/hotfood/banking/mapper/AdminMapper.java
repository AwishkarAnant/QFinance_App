package com.hotfood.banking.mapper;

import com.hotfood.banking.dto.response.AdminAccountResponse;
import com.hotfood.banking.dto.response.AuditLogResponse;
import com.hotfood.banking.dto.response.LoginHistoryResponse;
import com.hotfood.banking.entity.Account;
import com.hotfood.banking.entity.AuditLog;
import com.hotfood.banking.entity.LoginHistory;

public final class AdminMapper {

    private AdminMapper() {}

    public static AdminAccountResponse toResponse(Account a) {
        return new AdminAccountResponse(a.getId(), a.getAccountNumber(), a.getAccountType().name(),
                a.getBalance(), a.getStatus(), a.getUser().getFullName(), a.getUser().getEmail());
    }

    public static AuditLogResponse toResponse(AuditLog log) {
        return new AuditLogResponse(log.getId(), log.getUser() != null ? log.getUser().getEmail() : null,
                log.getAction(), log.getEntityName(), log.getEntityId(), log.getDetails(), log.getIpAddress(), log.getCreatedAt());
    }

    public static LoginHistoryResponse toResponse(LoginHistory h) {
        return new LoginHistoryResponse(h.getId(), h.getEmailAttempted(), h.getIpAddress(), h.getDeviceInfo(),
                h.getStatus(), h.getFailureReason(), h.getCreatedAt());
    }
}
