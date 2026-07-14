package com.hotfood.banking.mapper;

import com.hotfood.banking.dto.response.AccountResponse;
import com.hotfood.banking.entity.Account;

public final class AccountMapper {

    private AccountMapper() {}

    public static AccountResponse toResponse(Account account) {
        return new AccountResponse(
                account.getId(),
                account.getAccountNumber(),
                account.getAccountType().name(),
                account.getIfsc(),
                account.getBranchName(),
                account.getBalance(),
                account.getCurrency(),
                account.getStatus(),
                account.getOpenedAt()
        );
    }
}
