package com.hotfood.banking.scheduler;

import com.hotfood.banking.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * Identifies old transactions eligible for archival every 5 minutes.
 * Read-only summary job so it stays safe against the fixed schema.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TransactionCleanupJob {

    private static final int ARCHIVE_AFTER_DAYS = 90;

    private final TransactionRepository transactionRepository;

    @Scheduled(fixedRate = 300_000)
    public void run() {
        long start = System.currentTimeMillis();
        log.info("TransactionCleanupJob started");
        try {
            LocalDateTime cutoff = LocalDateTime.now().minusDays(ARCHIVE_AFTER_DAYS);
            long candidates = transactionRepository.countByCreatedAtBefore(cutoff);
            long duration = System.currentTimeMillis() - start;
            log.info("TransactionCleanupJob finished: archivalCandidates={}, cutoff={}, durationMs={}",
                    candidates, cutoff, duration);
        } catch (Exception ex) {
            long duration = System.currentTimeMillis() - start;
            log.error("TransactionCleanupJob failed after {}ms", duration, ex);
        }
    }
}
