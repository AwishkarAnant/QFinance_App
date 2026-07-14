package com.hotfood.banking.mapper;

import com.hotfood.banking.dto.response.BeneficiaryResponse;
import com.hotfood.banking.entity.Beneficiary;

public final class BeneficiaryMapper {

    private BeneficiaryMapper() {}

    public static BeneficiaryResponse toResponse(Beneficiary b) {
        return new BeneficiaryResponse(
                b.getId(),
                b.getNickname(),
                b.getBeneficiaryName(),
                b.getAccountNumber(),
                b.getIfsc(),
                b.getBankName(),
                Boolean.TRUE.equals(b.getIsFavorite()),
                b.getCreatedAt()
        );
    }
}
