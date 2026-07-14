package com.hotfood.banking.dto.response;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        BigDecimal savingsBalance,
        BigDecimal currentBalance,
        BigDecimal loanOutstanding,
        BigDecimal creditCardOutstanding,
        BigDecimal netWorth,
        BigDecimal monthlyIncome,
        BigDecimal monthlySpending,
        Integer creditScore,
        InvestmentSummary investmentSummary,
        List<UpcomingBill> upcomingBills,
        List<TransactionResponse> recentTransactions,
        List<MonthlyTrend> incomeVsExpense,
        List<CategorySlice> categoryDistribution
) {
    public record InvestmentSummary(BigDecimal totalInvested, BigDecimal totalMaturityValue, long fdCount, long rdCount) {}
    public record UpcomingBill(String name, String type, BigDecimal amount, String dueDate) {}
    public record MonthlyTrend(String month, BigDecimal income, BigDecimal expense) {}
    public record CategorySlice(String category, BigDecimal amount) {}
}
