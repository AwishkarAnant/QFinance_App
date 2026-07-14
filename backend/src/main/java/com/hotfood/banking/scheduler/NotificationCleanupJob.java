package com.hotfood.banking.scheduler;

import com.hotfood.banking.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * Deletes read notifications older than N days every 5 minutes.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationCleanupJob {

    private static final int RETENTION_DAYS = 30;

    private final NotificationRepository notificationRepository;

    @Scheduled(fixedRate = 300_000)
    public void run() {
        long start = System.currentTimeMillis();
        log.info("NotificationCleanupJob started");
        try {
            LocalDateTime cutoff = LocalDateTime.now().minusDays(RETENTION_DAYS);
            int deleted = notificationRepository.deleteReadOlderThan(cutoff);
            long duration = System.currentTimeMillis() - start;
            log.info("NotificationCleanupJob finished: deleted={}, cutoff={}, durationMs={}",
                    deleted, cutoff, duration);
        } catch (Exception ex) {
            long duration = System.currentTimeMillis() - start;
            log.error("NotificationCleanupJob failed after {}ms", duration, ex);
        }
    }
}
