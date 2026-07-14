package com.hotfood.banking.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;

public record LoanRequest(
        @NotBlank @Pattern(regexp = "PERSONAL|HOME|CAR") String loanType,
        @NotNull Long toAccountId,
        @NotNull @DecimalMin(value = "10000.0", message = "Minimum loan amount is 10,000") BigDecimal principalAmount,
        @NotNull Integer tenureMonths
) {}
