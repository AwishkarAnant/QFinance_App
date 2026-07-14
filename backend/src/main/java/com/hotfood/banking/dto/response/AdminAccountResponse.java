package com.hotfood.banking.dto.response;

import java.math.BigDecimal;

public record AdminAccountResponse(
        Long id,
        String accountNumber,
        String accountType,
        BigDecimal balance,
        String status,
        String ownerName,
        String ownerEmail
) {}
