package com.hotfood.banking.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransferResponse(
        String txnRef,
        String status,
        BigDecimal amount,
        BigDecimal balanceAfter,
        String payeeName,
        String protocol,
        LocalDateTime timestamp
) {}
