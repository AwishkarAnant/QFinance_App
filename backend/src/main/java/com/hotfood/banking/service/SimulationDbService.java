package com.hotfood.banking.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Runs real queries against the existing banking schema to generate DB spans
 * of varying weight for APM tools to trace.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SimulationDbService {

    private final JdbcTemplate jdbcTemplate;

    public Map<String, Object> runQuery(String complexity) {
        return switch (complexity == null ? "light" : complexity.toLowerCase()) {
            case "heavy" -> runHeavyQuery();
            case "light" -> runLightQuery();
            default -> throw new IllegalArgumentException("Unknown complexity: " + complexity);
        };
    }

    private Map<String, Object> runLightQuery() {
        long start = System.currentTimeMillis();
        log.info("Running light DB query (simple select on accounts)");
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM accounts", Integer.class);
        long elapsed = System.currentTimeMillis() - start;
        log.info("Light DB query finished: rowCount={}, elapsedMs={}", count, elapsed);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "OK");
        body.put("complexity", "light");
        body.put("rowCount", count);
        body.put("elapsedMs", elapsed);
        return body;
    }

    private Map<String, Object> runHeavyQuery() {
        long start = System.currentTimeMillis();
        log.info("Running heavy DB query (multi-table join + artificial delay)");

        // Artificial delay to simulate a slow downstream / lock contention.
        jdbcTemplate.execute("SELECT pg_sleep(0.3)");

        String sql = """
                SELECT t.id AS txn_id, t.amount, t.txn_type, t.status, t.merchant,
                       t.category, t.created_at, a.account_number, a.balance,
                       u.full_name, u.email
                FROM transactions t
                JOIN accounts a ON a.id = t.account_id
                JOIN users u ON u.id = a.user_id
                ORDER BY t.merchant, t.remarks
                LIMIT 500
                """;
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(sql);
        long elapsed = System.currentTimeMillis() - start;
        log.info("Heavy DB query finished: rowCount={}, elapsedMs={}", rows.size(), elapsed);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", "OK");
        body.put("complexity", "heavy");
        body.put("rowCount", rows.size());
        body.put("elapsedMs", elapsed);
        body.put("sample", rows.stream().limit(5).toList());
        return body;
    }
}
