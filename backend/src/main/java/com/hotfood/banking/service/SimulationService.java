package com.hotfood.banking.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Generates synthetic CPU / memory / latency / thread-pool workload so that
 * APM tools (Dynatrace, New Relic, Datadog, Elastic APM, OTel) have realistic
 * signals to observe. Not part of the core banking domain.
 */
@Slf4j
@Service
public class SimulationService {

    /** Sleeps the current request thread for the given number of milliseconds. */
    public Map<String, Object> simulateLatency(long targetMs) {
        long start = System.currentTimeMillis();
        log.info("Simulating latency of ~{}ms", targetMs);
        sleepQuietly(targetMs);
        long actual = System.currentTimeMillis() - start;
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "OK");
        body.put("requestedLatencyMs", targetMs);
        body.put("latencyMs", actual);
        return body;
    }

    public Map<String, Object> simulateRandomLatency() {
        long targetMs = ThreadLocalRandom.current().nextLong(100, 3001);
        return simulateLatency(targetMs);
    }

    /**
     * Burns CPU across a handful of worker threads for durationMs by repeatedly
     * checking primality of increasing candidates - a cheap, allocation-light way
     * to keep cores busy and visible in CPU profiling.
     */
    public Map<String, Object> burnCpu(long durationMs) {
        int threads = Math.max(1, Math.min(4, Runtime.getRuntime().availableProcessors()));
        log.info("Starting CPU burn: durationMs={}, threads={}", durationMs, threads);
        long start = System.currentTimeMillis();
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        AtomicLong workDone = new AtomicLong();
        try {
            long deadline = start + durationMs;
            var futures = new java.util.ArrayList<Future<?>>();
            for (int i = 0; i < threads; i++) {
                futures.add(executor.submit(() -> {
                    long n = 2;
                    while (System.currentTimeMillis() < deadline) {
                        if (isPrime(n)) {
                            workDone.incrementAndGet();
                        }
                        n++;
                    }
                }));
            }
            for (Future<?> f : futures) {
                f.get();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.warn("CPU burn interrupted", e);
        } catch (ExecutionException e) {
            log.error("CPU burn worker failed", e);
        } finally {
            executor.shutdownNow();
        }
        long elapsed = System.currentTimeMillis() - start;
        log.info("CPU burn finished: elapsedMs={}, primesFound={}", elapsed, workDone.get());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "OK");
        body.put("durationMs", elapsed);
        body.put("threadsUsed", threads);
        body.put("workDone", workDone.get());
        return body;
    }

    private boolean isPrime(long n) {
        if (n < 2) return false;
        if (n % 2 == 0) return n == 2;
        for (long i = 3; i * i <= n; i += 2) {
            if (n % i == 0) return false;
        }
        return true;
    }

    /** Allocates ~sizeMb of byte arrays, holds the reference for holdMs, then releases them. */
    public Map<String, Object> churnMemory(int sizeMb, long holdMs) {
        log.info("Allocating ~{}MB of heap, holding for {}ms", sizeMb, holdMs);
        long start = System.currentTimeMillis();
        java.util.List<byte[]> blocks = new java.util.ArrayList<>();
        int blockSize = 1024 * 1024; // 1MB
        long allocated = 0;
        try {
            for (int i = 0; i < sizeMb; i++) {
                byte[] block = new byte[blockSize];
                java.util.Arrays.fill(block, (byte) 1); // touch pages so they're really committed
                blocks.add(block);
                allocated += block.length;
            }
            sleepQuietly(holdMs);
        } catch (OutOfMemoryError oom) {
            log.error("OutOfMemoryError while simulating memory pressure at {}MB", sizeMb, oom);
            throw oom;
        } finally {
            blocks.clear();
        }
        long elapsed = System.currentTimeMillis() - start;
        log.info("Memory churn finished: allocatedBytes={}, elapsedMs={}", allocated, elapsed);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "OK");
        body.put("requestedMb", sizeMb);
        body.put("allocatedBytes", allocated);
        body.put("heldMs", holdMs);
        body.put("elapsedMs", elapsed);
        return body;
    }

    /**
     * Submits `count` blocking tasks to a small bounded executor to simulate
     * thread-pool saturation/rejection under load.
     */
    public Map<String, Object> simulateThreadPressure(int count, long durationMs) {
        int corePoolSize = 5;
        int queueCapacity = 10;
        log.info("Simulating thread pool pressure: count={}, durationMs={}, corePoolSize={}, queueCapacity={}",
                count, durationMs, corePoolSize, queueCapacity);
        ThreadPoolExecutor executor = new ThreadPoolExecutor(
                corePoolSize, corePoolSize, 0L, TimeUnit.MILLISECONDS,
                new ArrayBlockingQueue<>(queueCapacity));
        AtomicLong rejected = new AtomicLong();
        AtomicLong completed = new AtomicLong();
        executor.setRejectedExecutionHandler((r, exec) -> rejected.incrementAndGet());

        long start = System.currentTimeMillis();
        for (int i = 0; i < count; i++) {
            executor.execute(() -> {
                try {
                    Thread.sleep(durationMs);
                    completed.incrementAndGet();
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            });
        }
        executor.shutdown();
        try {
            boolean finished = executor.awaitTermination(durationMs + 5000, TimeUnit.MILLISECONDS);
            if (!finished) {
                log.warn("Thread pressure simulation did not fully drain within timeout, forcing shutdown");
                executor.shutdownNow();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            executor.shutdownNow();
        }
        long elapsed = System.currentTimeMillis() - start;
        log.info("Thread pool pressure finished: submitted={}, completed={}, rejected={}, elapsedMs={}",
                count, completed.get(), rejected.get(), elapsed);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "OK");
        body.put("requested", count);
        body.put("completed", completed.get());
        body.put("rejected", rejected.get());
        body.put("corePoolSize", corePoolSize);
        body.put("queueCapacity", queueCapacity);
        body.put("elapsedMs", elapsed);
        return body;
    }

    private void sleepQuietly(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.warn("Sleep interrupted", e);
        }
    }
}
