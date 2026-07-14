package com.hotfood.banking.controller;

import com.hotfood.banking.dto.response.PageResponse;
import com.hotfood.banking.dto.response.TransactionResponse;
import com.hotfood.banking.entity.Transaction;
import com.hotfood.banking.mapper.TransactionMapper;
import com.hotfood.banking.security.UserPrincipal;
import com.hotfood.banking.service.TransactionExportService;
import com.hotfood.banking.service.TransactionService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
@Tag(name = "Transactions", description = "Transaction history search, filtering and export")
public class TransactionController {

    private final TransactionService transactionService;
    private final TransactionExportService exportService;

    @GetMapping
    public ResponseEntity<PageResponse<TransactionResponse>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String txnType,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDir
    ) {
        Sort sort = Sort.by(Sort.Direction.fromString(sortDir), sortBy);
        Page<Transaction> result = transactionService.search(principal.getId(), txnType, category, status, from, to,
                search, PageRequest.of(page, size, sort));
        return ResponseEntity.ok(PageResponse.from(result.map(TransactionMapper::toResponse)));
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "csv") String format,
            @RequestParam(required = false) String txnType,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status
    ) {
        Page<Transaction> result = transactionService.search(principal.getId(), txnType, category, status, null, null,
                null, PageRequest.of(0, 5000, Sort.by(Sort.Direction.DESC, "createdAt")));

        byte[] data;
        MediaType mediaType;
        String filename;
        switch (format.toLowerCase()) {
            case "excel", "xlsx" -> {
                data = exportService.toExcel(result.getContent());
                mediaType = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
                filename = "transactions.xlsx";
            }
            case "pdf" -> {
                data = exportService.toPdf(result.getContent());
                mediaType = MediaType.APPLICATION_PDF;
                filename = "transactions.pdf";
            }
            default -> {
                data = exportService.toCsv(result.getContent());
                mediaType = MediaType.parseMediaType("text/csv");
                filename = "transactions.csv";
            }
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
                .body(data);
    }
}
