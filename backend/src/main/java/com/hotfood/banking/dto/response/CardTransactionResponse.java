package com.hotfood.banking.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CardTransactionResponse(
        Long id,
        String merchant,
        String category,
        BigDecimal amount,
        String status,
        LocalDateTime createdAt
) {}
