package com.hotfood.banking.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionResponse(
        Long id,
        String txnRef,
        String accountNumber,
        String txnType,
        String protocol,
        BigDecimal amount,
        BigDecimal balanceAfter,
        String payeeName,
        String merchant,
        String category,
        String remarks,
        String status,
        LocalDateTime createdAt
) {}
