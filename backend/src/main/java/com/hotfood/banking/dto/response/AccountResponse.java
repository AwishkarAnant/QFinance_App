package com.hotfood.banking.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AccountResponse(
        Long id,
        String accountNumber,
        String accountType,
        String ifsc,
        String branchName,
        BigDecimal balance,
        String currency,
        String status,
        LocalDateTime openedAt
) {}
