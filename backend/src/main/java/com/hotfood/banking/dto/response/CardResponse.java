package com.hotfood.banking.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CardResponse(
        Long id,
        String cardNumberMasked,
        String cardType,
        String cardVariant,
        BigDecimal creditLimit,
        BigDecimal outstanding,
        BigDecimal minimumDue,
        BigDecimal availableLimit,
        LocalDate billDueDate,
        Integer rewardPoints,
        String status,
        LocalDate expiryDate
) {}
