package com.hotfood.banking.dto.response;

import java.time.LocalDateTime;

public record BeneficiaryResponse(
        Long id,
        String nickname,
        String beneficiaryName,
        String accountNumber,
        String ifsc,
        String bankName,
        boolean favorite,
        LocalDateTime createdAt
) {}
