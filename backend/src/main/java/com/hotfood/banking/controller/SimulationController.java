package com.hotfood.banking.controller;

import com.hotfood.banking.exception.BusinessException;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.service.SimulationDbService;
import com.hotfood.banking.service.SimulationExternalService;
import com.hotfood.banking.service.SimulationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.*;

import java.sql.SQLException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeoutException;

/**
 * Public, non-authenticated endpoints that exist purely to generate realistic
 * workload (latency, CPU, memory, DB, thread-pool, errors, downstream calls)
 * for APM tools to observe. Not part of the banking domain itself.
 */
@Slf4j
@RestController
@RequestMapping("/api/simulate")
@RequiredArgsConstructor
@Tag(name = "Simulation", description = "APM workload simulation endpoints (public, unauthenticated)")
public class SimulationController {

    private static final Set<String> VALID_ERROR_TYPES = Set.of(
            "400", "401", "403", "404", "500", "timeout", "npe", "sql", "illegal-state", "business");

    private final SimulationService simulationService;
    private final SimulationDbService simulationDbService;
    private final SimulationExternalService simulationExternalService;

    @GetMapping("/latency/fast")
    public ResponseEntity<Map<String, Object>> latencyFast() {
        long ms = 50 + (long) (Math.random() * 50); // 50-100ms
        return ResponseEntity.ok(simulationService.simulateLatency(ms));
    }

    @GetMapping("/latency/medium")
    public ResponseEntity<Map<String, Object>> latencyMedium() {
        return ResponseEntity.ok(simulationService.simulateLatency(500));
    }

    @GetMapping("/latency/slow")
    public ResponseEntity<Map<String, Object>> latencySlow() {
        return ResponseEntity.ok(simulationService.simulateLatency(2000));
    }

    @GetMapping("/latency/very-slow")
    public ResponseEntity<Map<String, Object>> latencyVerySlow() {
        return ResponseEntity.ok(simulationService.simulateLatency(5000));
    }

    @GetMapping("/latency/random")
    public ResponseEntity<Map<String, Object>> latencyRandom() {
        return ResponseEntity.ok(simulationService.simulateRandomLatency());
    }

    @GetMapping("/cpu")
    public ResponseEntity<Map<String, Object>> cpu(@RequestParam(defaultValue = "2000") long durationMs) {
        long capped = Math.min(durationMs, 30_000);
        return ResponseEntity.ok(simulationService.burnCpu(capped));
    }

    @GetMapping("/memory")
    public ResponseEntity<Map<String, Object>> memory(@RequestParam(defaultValue = "50") int sizeMb,
                                                        @RequestParam(defaultValue = "5000") long holdMs) {
        int cappedSize = Math.min(sizeMb, 512);
        long cappedHold = Math.min(holdMs, 60_000);
        return ResponseEntity.ok(simulationService.churnMemory(cappedSize, cappedHold));
    }

    @GetMapping("/db")
    public ResponseEntity<Map<String, Object>> db(@RequestParam(defaultValue = "light") String complexity) {
        return ResponseEntity.ok(simulationDbService.runQuery(complexity));
    }

    @GetMapping("/thread")
    public ResponseEntity<Map<String, Object>> thread(@RequestParam(defaultValue = "20") int count,
                                                        @RequestParam(defaultValue = "3000") long durationMs) {
        int cappedCount = Math.min(count, 200);
        long cappedDuration = Math.min(durationMs, 30_000);
        return ResponseEntity.ok(simulationService.simulateThreadPressure(cappedCount, cappedDuration));
    }

    @GetMapping("/error/{type}")
    public ResponseEntity<Map<String, Object>> error(@PathVariable String type) {
        String normalized = type == null ? "" : type.toLowerCase();
        if (!VALID_ERROR_TYPES.contains(normalized)) {
            throw new BusinessException("Unknown error type: " + type + ". Valid types: " + VALID_ERROR_TYPES,
                    HttpStatus.BAD_REQUEST);
        }
        log.info("Simulating error of type '{}'", normalized);
        switch (normalized) {
            case "400" -> throw new BusinessException("Simulated bad request: invalid parameter supplied", HttpStatus.BAD_REQUEST);
            case "401" -> throw new BadCredentialsException("Simulated unauthorized access");
            case "403" -> throw new AccessDeniedException("Simulated forbidden access");
            case "404" -> throw new ResourceNotFoundException("Simulated resource not found");
            case "500" -> throw new RuntimeException("Simulated internal server error");
            case "timeout" -> throw new RuntimeException("Simulated timeout calling downstream service",
                    new TimeoutException("Downstream service did not respond within SLA"));
            case "sql" -> throw new RuntimeException("Simulated database failure",
                    new SQLException("connection reset by peer", "08006"));
            case "illegal-state" -> throw new IllegalStateException("Simulated illegal state: account already closed");
            case "business" -> throw new BusinessException("Simulated business rule violation: daily transfer limit exceeded",
                    HttpStatus.UNPROCESSABLE_ENTITY);
            case "npe" -> {
                String willBeNull = null;
                log.info("About to trigger NPE, length={}", willBeNull.length()); // deliberate NPE
            }
            default -> throw new BusinessException("Unhandled error type: " + type, HttpStatus.BAD_REQUEST);
        }
        // unreachable
        return ResponseEntity.ok(Map.of());
    }

    @GetMapping("/external/{service}")
    public ResponseEntity<Map<String, Object>> external(@PathVariable String service) {
        String normalized = service == null ? "" : service.toLowerCase();
        if (!SimulationExternalService.KNOWN_SERVICES.contains(normalized)) {
            throw new BusinessException("Unknown external service: " + service
                    + ". Valid services: " + SimulationExternalService.KNOWN_SERVICES, HttpStatus.BAD_REQUEST);
        }
        return ResponseEntity.ok(simulationExternalService.call(normalized));
    }
}
