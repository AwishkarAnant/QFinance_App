package com.hotfood.banking.controller;

import com.hotfood.banking.dto.request.TransferRequest;
import com.hotfood.banking.dto.response.TransferResponse;
import com.hotfood.banking.security.UserPrincipal;
import com.hotfood.banking.service.TransferService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/transfer")
@RequiredArgsConstructor
@Tag(name = "Fund Transfer", description = "IMPS / NEFT / RTGS / UPI money transfers")
public class TransferController {

    private final TransferService transferService;

    @PostMapping
    public ResponseEntity<TransferResponse> transfer(@AuthenticationPrincipal UserPrincipal principal,
                                                       @Valid @RequestBody TransferRequest request) {
        return ResponseEntity.ok(transferService.transfer(principal.getId(), request));
    }
}
