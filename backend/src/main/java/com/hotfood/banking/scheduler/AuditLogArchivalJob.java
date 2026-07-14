package com.hotfood.banking.scheduler;

import com.hotfood.banking.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Logs a periodic summary of audit log volume every 10 minutes, simulating
 * an archival sweep for older audit trail entries.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AuditLogArchivalJob {

    private final AuditLogRepository auditLogRepository;

    @Scheduled(fixedRate = 600_000)
    public void run() {
        long start = System.currentTimeMillis();
        log.info("AuditLogArchivalJob started");
        try {
            long total = auditLogRepository.count();
            long duration = System.currentTimeMillis() - start;
            log.info("AuditLogArchivalJob finished: totalAuditLogs={}, durationMs={}", total, duration);
        } catch (Exception ex) {
            long duration = System.currentTimeMillis() - start;
            log.error("AuditLogArchivalJob failed after {}ms", duration, ex);
        }
    }
}
