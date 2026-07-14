package com.hotfood.banking.dto.request;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record TransferRequest(
        @NotNull(message = "Source account is required") Long fromAccountId,
        Long beneficiaryId,
        String payeeName,
        String accountNumber,
        String ifsc,
        @NotNull(message = "Amount is required") @DecimalMin(value = "1.0", message = "Amount must be at least 1") BigDecimal amount,
        String remarks,
        @NotBlank(message = "Protocol is required") @Pattern(regexp = "IMPS|NEFT|RTGS|UPI", message = "Protocol must be IMPS, NEFT, RTGS or UPI") String protocol
) {}
