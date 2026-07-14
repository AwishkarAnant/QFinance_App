package com.hotfood.banking.controller;

import com.hotfood.banking.dto.request.LoanRequest;
import com.hotfood.banking.dto.response.LoanResponse;
import com.hotfood.banking.mapper.LoanMapper;
import com.hotfood.banking.security.UserPrincipal;
import com.hotfood.banking.service.LoanService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/loans")
@RequiredArgsConstructor
@Tag(name = "Loans", description = "Personal, home and car loans with EMI calculator and foreclosure")
public class LoanController {

    private final LoanService loanService;

    @GetMapping
    public ResponseEntity<List<LoanResponse>> list(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(loanService.getLoans(principal.getId()).stream().map(LoanMapper::toResponse).toList());
    }

    @GetMapping("/calculate-emi")
    public ResponseEntity<Map<String, BigDecimal>> calculateEmi(@RequestParam String loanType,
                                                                  @RequestParam BigDecimal principal,
                                                                  @RequestParam int tenureMonths) {
        var result = loanService.calculateEmi(loanType, principal, tenureMonths);
        return ResponseEntity.ok(Map.of(
                "interestRate", result.rate(),
                "emiAmount", result.emi(),
                "totalPayable", result.totalPayable(),
                "totalInterest", result.totalInterest()
        ));
    }

    @PostMapping
    public ResponseEntity<LoanResponse> apply(@AuthenticationPrincipal UserPrincipal principal, @Valid @RequestBody LoanRequest request) {
        return ResponseEntity.ok(LoanMapper.toResponse(loanService.applyForLoan(principal.getId(), request)));
    }

    @PostMapping("/{id}/foreclose")
    public ResponseEntity<LoanResponse> foreclose(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal principal,
                                                    @RequestParam Long fromAccountId) {
        return ResponseEntity.ok(LoanMapper.toResponse(loanService.foreclose(id, principal.getId(), fromAccountId)));
    }
}
