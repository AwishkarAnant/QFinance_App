package com.hotfood.banking.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record BeneficiaryRequest(
        @NotBlank(message = "Nickname is required") String nickname,
        @NotBlank(message = "Beneficiary name is required") String beneficiaryName,
        @NotBlank(message = "Account number is required") @Pattern(regexp = "^[0-9]{9,18}$", message = "Enter a valid account number") String accountNumber,
        @NotBlank(message = "IFSC is required") @Pattern(regexp = "^[A-Z]{4}0[A-Z0-9]{6}$", message = "Enter a valid IFSC code") String ifsc,
        String bankName
) {}
