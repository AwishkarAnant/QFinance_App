package com.hotfood.banking.scheduler;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Enables Spring's @Scheduled support so the background jobs in this package
 * run periodically, generating steady background workload/traces for APM tools.
 */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
