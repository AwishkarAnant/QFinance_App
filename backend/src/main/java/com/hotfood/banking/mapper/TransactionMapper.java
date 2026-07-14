package com.hotfood.banking.mapper;

import com.hotfood.banking.dto.response.TransactionResponse;
import com.hotfood.banking.entity.Transaction;

public final class TransactionMapper {

    private TransactionMapper() {}

    public static TransactionResponse toResponse(Transaction t) {
        return new TransactionResponse(
                t.getId(),
                t.getTxnRef(),
                t.getAccount().getAccountNumber(),
                t.getTxnType(),
                t.getProtocol(),
                t.getAmount(),
                t.getBalanceAfter(),
                t.getPayeeName(),
                t.getMerchant(),
                t.getCategory(),
                t.getRemarks(),
                t.getStatus(),
                t.getCreatedAt()
        );
    }
}
