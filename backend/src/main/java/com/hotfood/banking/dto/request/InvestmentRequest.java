package com.hotfood.banking.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;

public record InvestmentRequest(
        @NotBlank @Pattern(regexp = "FD|RD") String investmentType,
        @NotNull Long fromAccountId,
        @NotNull @DecimalMin(value = "500.0", message = "Minimum investment amount is 500") BigDecimal principalAmount,
        @NotNull Integer tenureMonths
) {}
