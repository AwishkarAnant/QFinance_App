package com.hotfood.banking.dto.response;

import java.time.LocalDateTime;

public record AuditLogResponse(
        Long id,
        String userEmail,
        String action,
        String entityName,
        String entityId,
        String details,
        String ipAddress,
        LocalDateTime createdAt
) {}
