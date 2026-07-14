package com.hotfood.banking.dto.response;

import java.time.LocalDateTime;

public record LoginHistoryResponse(
        Long id,
        String emailAttempted,
        String ipAddress,
        String deviceInfo,
        String status,
        String failureReason,
        LocalDateTime createdAt
) {}
