package com.hotfood.banking.controller;

import com.hotfood.banking.dto.request.InvestmentRequest;
import com.hotfood.banking.dto.response.InvestmentResponse;
import com.hotfood.banking.mapper.InvestmentMapper;
import com.hotfood.banking.security.UserPrincipal;
import com.hotfood.banking.service.InvestmentService;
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
@RequestMapping("/api/investments")
@RequiredArgsConstructor
@Tag(name = "Wealth Management", description = "Fixed Deposit and Recurring Deposit booking and calculator")
public class InvestmentController {

    private final InvestmentService investmentService;

    @GetMapping
    public ResponseEntity<List<InvestmentResponse>> list(@AuthenticationPrincipal UserPrincipal principal,
                                                           @RequestParam(required = false) String type) {
        return ResponseEntity.ok(investmentService.getInvestments(principal.getId(), type).stream()
                .map(InvestmentMapper::toResponse).toList());
    }

    @GetMapping("/calculate")
    public ResponseEntity<Map<String, BigDecimal>> calculate(@RequestParam String type,
                                                               @RequestParam BigDecimal principal,
                                                               @RequestParam int tenureMonths) {
        var result = investmentService.calculate(type, principal, tenureMonths);
        return ResponseEntity.ok(Map.of(
                "maturityAmount", result.maturityAmount(),
                "interestEarned", result.interestEarned(),
                "taxDeducted", result.taxDeducted()
        ));
    }

    @PostMapping
    public ResponseEntity<InvestmentResponse> book(@AuthenticationPrincipal UserPrincipal principal,
                                                     @Valid @RequestBody InvestmentRequest request) {
        return ResponseEntity.ok(InvestmentMapper.toResponse(investmentService.book(principal.getId(), request)));
    }
}
