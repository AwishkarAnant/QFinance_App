package com.hotfood.banking.service;

import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import io.github.resilience4j.retry.Retry;
import io.github.resilience4j.retry.RetryRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

/**
 * Mocks calls to downstream partner services (UPI, payment gateway, SMS,
 * email, credit bureau) with randomized outcomes, wrapped in Resilience4j
 * retry + circuit breaker so failure/recovery patterns are visible to APM
 * tools.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SimulationExternalService {

    public static final Set<String> KNOWN_SERVICES = Set.of("upi", "payment-gateway", "sms", "email", "credit-bureau");

    private final CircuitBreakerRegistry circuitBreakerRegistry;
    private final RetryRegistry retryRegistry;

    public Map<String, Object> call(String service) {
        CircuitBreaker circuitBreaker = circuitBreakerRegistry.circuitBreaker(service);
        Retry retry = retryRegistry.retry(service);
        AtomicInteger attempts = new AtomicInteger(0);

        long start = System.currentTimeMillis();
        Supplier<String> base = () -> attemptCall(service, attempts);
        Supplier<String> decorated = CircuitBreaker.decorateSupplier(circuitBreaker,
                Retry.decorateSupplier(retry, base));

        Map<String, Object> body = new LinkedHashMap<>();
        try {
            String outcome = decorated.get();
            body.put("outcome", "SUCCESS");
            body.put("detail", outcome);
            log.info("External call to {} succeeded after {} attempt(s)", service, attempts.get());
        } catch (Exception ex) {
            body.put("outcome", "FAILURE");
            body.put("error", ex.getClass().getSimpleName() + ": " + ex.getMessage());
            log.error("External call to {} failed after {} attempt(s): {}", service, attempts.get(), ex.getMessage(), ex);
        }
        long elapsed = System.currentTimeMillis() - start;

        body.put("service", service);
        body.put("attempts", attempts.get());
        body.put("latencyMs", elapsed);
        body.put("circuitBreakerState", circuitBreaker.getState().name());
        return body;
    }

    private String attemptCall(String service, AtomicInteger attempts) {
        attempts.incrementAndGet();
        int simulatedLatencyMs = ThreadLocalRandom.current().nextInt(100, 800);
        sleepQuietly(simulatedLatencyMs);

        int roll = ThreadLocalRandom.current().nextInt(100);
        if (roll < 70) {
            log.info("Simulated call to external service '{}' succeeded (latency={}ms)", service, simulatedLatencyMs);
            return "Accepted by " + service + " in " + simulatedLatencyMs + "ms";
        } else if (roll < 85) {
            log.warn("Simulated call to external service '{}' failed (latency={}ms)", service, simulatedLatencyMs);
            throw new RuntimeException("Simulated downstream error from " + service);
        } else {
            log.warn("Simulated call to external service '{}' timed out (latency={}ms)", service, simulatedLatencyMs);
            throw new RuntimeException("Simulated timeout calling " + service,
                    new TimeoutException(service + " did not respond in time"));
        }
    }

    private void sleepQuietly(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
