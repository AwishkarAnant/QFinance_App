package com.hotfood.banking.security;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory blacklist for tokens invalidated via logout.
 * Adequate for a single-instance demo app; a real multi-node deployment would use a shared store (Redis).
 */
@Component
public class TokenBlacklist {

    private final Map<String, Long> blacklisted = new ConcurrentHashMap<>();

    public void blacklist(String token) {
        blacklisted.put(token, System.currentTimeMillis());
    }

    public boolean isBlacklisted(String token) {
        return blacklisted.containsKey(token);
    }
}
