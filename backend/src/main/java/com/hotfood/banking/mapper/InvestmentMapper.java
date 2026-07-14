package com.hotfood.banking.mapper;

import com.hotfood.banking.dto.response.InvestmentResponse;
import com.hotfood.banking.entity.Investment;

public final class InvestmentMapper {

    private InvestmentMapper() {}

    public static InvestmentResponse toResponse(Investment i) {
        return new InvestmentResponse(
                i.getId(), i.getInvestmentType(), i.getPrincipalAmount(), i.getInterestRate(),
                i.getTenureMonths(), i.getMaturityAmount(), i.getInterestEarned(), i.getTaxDeducted(),
                i.getStartDate(), i.getMaturityDate(), i.getStatus()
        );
    }
}
