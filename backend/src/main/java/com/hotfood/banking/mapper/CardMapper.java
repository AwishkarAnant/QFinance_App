package com.hotfood.banking.mapper;

import com.hotfood.banking.dto.response.CardResponse;
import com.hotfood.banking.dto.response.CardTransactionResponse;
import com.hotfood.banking.entity.Card;
import com.hotfood.banking.entity.CardTransaction;

public final class CardMapper {

    private CardMapper() {}

    public static CardResponse toResponse(Card c) {
        return new CardResponse(
                c.getId(), c.getCardNumberMasked(), c.getCardType(), c.getCardVariant(),
                c.getCreditLimit(), c.getOutstanding(), c.getMinimumDue(),
                c.getCreditLimit().subtract(c.getOutstanding()),
                c.getBillDueDate(), c.getRewardPoints(), c.getStatus(), c.getExpiryDate()
        );
    }

    public static CardTransactionResponse toResponse(CardTransaction t) {
        return new CardTransactionResponse(t.getId(), t.getMerchant(), t.getCategory(), t.getAmount(), t.getStatus(), t.getCreatedAt());
    }
}
