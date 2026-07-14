package com.hotfood.banking.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record InvestmentResponse(
        Long id,
        String investmentType,
        BigDecimal principalAmount,
        BigDecimal interestRate,
        Integer tenureMonths,
        BigDecimal maturityAmount,
        BigDecimal interestEarned,
        BigDecimal taxDeducted,
        LocalDate startDate,
        LocalDate maturityDate,
        String status
) {}
