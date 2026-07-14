package com.hotfood.banking.controller;

import com.hotfood.banking.dto.response.*;
import com.hotfood.banking.mapper.AdminMapper;
import com.hotfood.banking.mapper.TransactionMapper;
import com.hotfood.banking.mapper.UserMapper;
import com.hotfood.banking.service.AdminService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Administrative panel: users, accounts, transactions, audit logs")
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/summary")
    public ResponseEntity<AdminSummaryResponse> summary() {
        return ResponseEntity.ok(adminService.getSummary());
    }

    @GetMapping("/users")
    public ResponseEntity<PageResponse<UserResponse>> users(@RequestParam(required = false) String search,
                                                              @RequestParam(defaultValue = "0") int page,
                                                              @RequestParam(defaultValue = "20") int size) {
        var result = adminService.searchUsers(search, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return ResponseEntity.ok(PageResponse.from(result.map(UserMapper::toResponse)));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<UserResponse> updateStatus(@PathVariable Long id, @RequestParam String status) {
        return ResponseEntity.ok(UserMapper.toResponse(adminService.updateUserStatus(id, status)));
    }

    @GetMapping("/accounts")
    public ResponseEntity<PageResponse<AdminAccountResponse>> accounts(@RequestParam(defaultValue = "0") int page,
                                                                         @RequestParam(defaultValue = "20") int size) {
        var result = adminService.getAccounts(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return ResponseEntity.ok(PageResponse.from(result.map(AdminMapper::toResponse)));
    }

    @GetMapping("/transactions")
    public ResponseEntity<PageResponse<TransactionResponse>> transactions(@RequestParam(defaultValue = "0") int page,
                                                                            @RequestParam(defaultValue = "20") int size) {
        var result = adminService.getTransactions(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
        return ResponseEntity.ok(PageResponse.from(result.map(TransactionMapper::toResponse)));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<PageResponse<AuditLogResponse>> auditLogs(@RequestParam(defaultValue = "0") int page,
                                                                      @RequestParam(defaultValue = "20") int size) {
        var result = adminService.getAuditLogs(PageRequest.of(page, size));
        return ResponseEntity.ok(PageResponse.from(result.map(AdminMapper::toResponse)));
    }

    @GetMapping("/login-history")
    public ResponseEntity<PageResponse<LoginHistoryResponse>> loginHistory(@RequestParam(required = false) String status,
                                                                             @RequestParam(defaultValue = "0") int page,
                                                                             @RequestParam(defaultValue = "20") int size) {
        var result = adminService.getLoginHistory(status, PageRequest.of(page, size));
        return ResponseEntity.ok(PageResponse.from(result.map(AdminMapper::toResponse)));
    }
}
