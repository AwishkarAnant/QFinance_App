package com.hotfood.banking.service;

import com.hotfood.banking.dto.response.DashboardResponse;
import com.hotfood.banking.entity.Account;
import com.hotfood.banking.entity.AccountType;
import com.hotfood.banking.entity.Loan;
import com.hotfood.banking.entity.Transaction;
import com.hotfood.banking.mapper.TransactionMapper;
import com.hotfood.banking.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final AccountRepository accountRepository;
    private final LoanRepository loanRepository;
    private final CardRepository cardRepository;
    private final InvestmentRepository investmentRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public DashboardResponse getDashboard(Long userId) {
        List<Account> accounts = accountRepository.findByUserId(userId);

        BigDecimal savings = sumByType(accounts, AccountType.SAVINGS);
        BigDecimal current = sumByType(accounts, AccountType.CURRENT);

        BigDecimal loanOutstanding = loanRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .filter(l -> "ACTIVE".equals(l.getStatus()))
                .map(Loan::getOutstandingBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal cardOutstanding = cardRepository.findByUserId(userId).stream()
                .map(c -> c.getOutstanding())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalInvested = investmentRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(i -> i.getPrincipalAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalMaturity = investmentRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(i -> i.getMaturityAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long fdCount = investmentRepository.findByUserIdAndInvestmentTypeOrderByCreatedAtDesc(userId, "FD").size();
        long rdCount = investmentRepository.findByUserIdAndInvestmentTypeOrderByCreatedAtDesc(userId, "RD").size();

        BigDecimal netWorth = savings.add(current).add(totalInvested).subtract(loanOutstanding).subtract(cardOutstanding);

        LocalDateTime monthStart = LocalDateTime.now().withDayOfMonth(1).toLocalDate().atStartOfDay();
        BigDecimal monthlyIncome = transactionRepository.sumByUserAndTypeSince(userId, "CREDIT", monthStart);
        BigDecimal monthlySpending = transactionRepository.sumByUserAndTypeSince(userId, "DEBIT", monthStart);

        int creditScore = userRepository.findById(userId).map(u -> u.getCreditScore()).orElse(750);

        List<Transaction> recent = transactionRepository.findTop5ByAccount_User_IdOrderByCreatedAtDesc(userId);

        List<DashboardResponse.MonthlyTrend> trend = buildMonthlyTrend(userId);
        List<DashboardResponse.CategorySlice> categories = transactionRepository
                .categoryBreakdown(userId, LocalDateTime.now().minusMonths(1)).stream()
                .map(c -> new DashboardResponse.CategorySlice(c.getCategory() == null ? "Other" : c.getCategory(), c.getTotal()))
                .toList();

        List<DashboardResponse.UpcomingBill> bills = new ArrayList<>();
        cardRepository.findByUserId(userId).forEach(c -> {
            if (c.getBillDueDate() != null) {
                bills.add(new DashboardResponse.UpcomingBill(c.getCardVariant() + " Credit Card", "CREDIT_CARD",
                        c.getMinimumDue(), c.getBillDueDate().toString()));
            }
        });
        loanRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .filter(l -> "ACTIVE".equals(l.getStatus()) && l.getNextEmiDate() != null)
                .forEach(l -> bills.add(new DashboardResponse.UpcomingBill(l.getLoanType() + " Loan EMI", "LOAN",
                        l.getEmiAmount(), l.getNextEmiDate().toString())));

        return new DashboardResponse(
                savings, current, loanOutstanding, cardOutstanding, netWorth,
                nullSafe(monthlyIncome), nullSafe(monthlySpending), creditScore,
                new DashboardResponse.InvestmentSummary(totalInvested, totalMaturity, fdCount, rdCount),
                bills,
                recent.stream().map(TransactionMapper::toResponse).toList(),
                trend,
                categories
        );
    }

    private List<DashboardResponse.MonthlyTrend> buildMonthlyTrend(Long userId) {
        Map<String, BigDecimal[]> byMonth = new LinkedHashMap<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM yyyy");
        LocalDateTime now = LocalDateTime.now();
        for (int i = 5; i >= 0; i--) {
            byMonth.put(now.minusMonths(i).format(fmt), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
        }
        LocalDateTime since = now.minusMonths(6).withDayOfMonth(1).toLocalDate().atStartOfDay();
        var page = transactionRepository.search(userId, null, null, "SUCCESS", since, now, null,
                org.springframework.data.domain.PageRequest.of(0, 5000));
        for (Transaction t : page.getContent()) {
            String key = t.getCreatedAt().format(fmt);
            BigDecimal[] pair = byMonth.get(key);
            if (pair == null) continue;
            if ("CREDIT".equals(t.getTxnType())) {
                pair[0] = pair[0].add(t.getAmount());
            } else {
                pair[1] = pair[1].add(t.getAmount());
            }
        }
        List<DashboardResponse.MonthlyTrend> result = new ArrayList<>();
        byMonth.forEach((month, pair) -> result.add(new DashboardResponse.MonthlyTrend(month, pair[0], pair[1])));
        return result;
    }

    private BigDecimal sumByType(List<Account> accounts, AccountType type) {
        return accounts.stream()
                .filter(a -> a.getAccountType() == type)
                .map(Account::getBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal nullSafe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
