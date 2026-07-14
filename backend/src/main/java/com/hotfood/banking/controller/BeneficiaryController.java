package com.hotfood.banking.controller;

import com.hotfood.banking.dto.request.BeneficiaryRequest;
import com.hotfood.banking.dto.response.BeneficiaryResponse;
import com.hotfood.banking.mapper.BeneficiaryMapper;
import com.hotfood.banking.security.UserPrincipal;
import com.hotfood.banking.service.BeneficiaryService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/beneficiaries")
@RequiredArgsConstructor
@Tag(name = "Beneficiaries", description = "Manage transfer beneficiaries")
public class BeneficiaryController {

    private final BeneficiaryService beneficiaryService;

    @GetMapping
    public ResponseEntity<List<BeneficiaryResponse>> list(@AuthenticationPrincipal UserPrincipal principal,
                                                            @RequestParam(required = false) String search) {
        var beneficiaries = (search == null || search.isBlank())
                ? beneficiaryService.getBeneficiaries(principal.getId())
                : beneficiaryService.search(principal.getId(), search);
        return ResponseEntity.ok(beneficiaries.stream().map(BeneficiaryMapper::toResponse).toList());
    }

    @PostMapping
    public ResponseEntity<BeneficiaryResponse> add(@AuthenticationPrincipal UserPrincipal principal,
                                                     @Valid @RequestBody BeneficiaryRequest request) {
        return ResponseEntity.ok(BeneficiaryMapper.toResponse(beneficiaryService.addBeneficiary(principal.getId(), request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<BeneficiaryResponse> update(@PathVariable Long id,
                                                        @AuthenticationPrincipal UserPrincipal principal,
                                                        @Valid @RequestBody BeneficiaryRequest request) {
        return ResponseEntity.ok(BeneficiaryMapper.toResponse(beneficiaryService.updateBeneficiary(id, principal.getId(), request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal principal) {
        beneficiaryService.deleteBeneficiary(id, principal.getId());
        return ResponseEntity.ok(Map.of("message", "Beneficiary removed"));
    }

    @PatchMapping("/{id}/favorite")
    public ResponseEntity<BeneficiaryResponse> toggleFavorite(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(BeneficiaryMapper.toResponse(beneficiaryService.toggleFavorite(id, principal.getId())));
    }
}
