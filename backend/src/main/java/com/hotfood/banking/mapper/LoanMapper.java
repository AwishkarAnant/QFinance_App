package com.hotfood.banking.mapper;

import com.hotfood.banking.dto.response.LoanResponse;
import com.hotfood.banking.entity.Loan;

public final class LoanMapper {

    private LoanMapper() {}

    public static LoanResponse toResponse(Loan l) {
        return new LoanResponse(
                l.getId(), l.getLoanType(), l.getPrincipalAmount(), l.getInterestRate(), l.getTenureMonths(),
                l.getEmiAmount(), l.getOutstandingBalance(), l.getDisbursedDate(), l.getNextEmiDate(), l.getStatus()
        );
    }
}
