package com.hotfood.banking.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record LoanResponse(
        Long id,
        String loanType,
        BigDecimal principalAmount,
        BigDecimal interestRate,
        Integer tenureMonths,
        BigDecimal emiAmount,
        BigDecimal outstandingBalance,
        LocalDate disbursedDate,
        LocalDate nextEmiDate,
        String status
) {}
