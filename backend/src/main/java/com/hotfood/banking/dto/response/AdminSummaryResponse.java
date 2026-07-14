package com.hotfood.banking.dto.response;

public record AdminSummaryResponse(
        long totalUsers,
        long activeUsers,
        long lockedUsers,
        long totalAccounts,
        long totalTransactionsToday,
        long totalLoans,
        long totalCards,
        long failedLoginsLast24h
) {}
