package com.hotfood.banking.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record PayBillRequest(
        @NotNull Long fromAccountId,
        @NotNull @DecimalMin(value = "1.0") BigDecimal amount
) {}
