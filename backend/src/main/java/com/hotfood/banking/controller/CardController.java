package com.hotfood.banking.controller;

import com.hotfood.banking.dto.request.PayBillRequest;
import com.hotfood.banking.dto.response.CardResponse;
import com.hotfood.banking.dto.response.CardTransactionResponse;
import com.hotfood.banking.mapper.CardMapper;
import com.hotfood.banking.security.UserPrincipal;
import com.hotfood.banking.service.CardService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cards")
@RequiredArgsConstructor
@Tag(name = "Credit Cards", description = "Credit card statements, bill payments and rewards")
public class CardController {

    private final CardService cardService;

    @GetMapping
    public ResponseEntity<List<CardResponse>> list(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(cardService.getCards(principal.getId()).stream().map(CardMapper::toResponse).toList());
    }

    @GetMapping("/{id}/transactions")
    public ResponseEntity<List<CardTransactionResponse>> transactions(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(cardService.getRecentPurchases(id, principal.getId()).stream().map(CardMapper::toResponse).toList());
    }

    @PostMapping("/{id}/pay")
    public ResponseEntity<CardResponse> payBill(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal principal,
                                                 @Valid @RequestBody PayBillRequest request) {
        return ResponseEntity.ok(CardMapper.toResponse(cardService.payBill(id, principal.getId(), request)));
    }
}
