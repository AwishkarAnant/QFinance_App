package com.hotfood.banking.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Mock OTP provider — generates and validates OTPs in-memory instead of
 * dispatching real SMS/email, since this app simulates a banking workflow.
 */
@Slf4j
@Service
public class OtpService {

    private record OtpEntry(String otp, Instant expiresAt) {}

    private final Map<String, OtpEntry> otpStore = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private static final long OTP_TTL_SECONDS = 300;

    public String generateOtp(String key) {
        String otp = String.format("%06d", random.nextInt(1_000_000));
        otpStore.put(key, new OtpEntry(otp, Instant.now().plusSeconds(OTP_TTL_SECONDS)));
        log.info("Mock OTP generated for [{}]: {}", key, otp);
        return otp;
    }

    public boolean verifyOtp(String key, String otp) {
        OtpEntry entry = otpStore.get(key);
        if (entry == null || Instant.now().isAfter(entry.expiresAt())) {
            return false;
        }
        boolean valid = entry.otp().equals(otp);
        if (valid) {
            otpStore.remove(key);
        }
        return valid;
    }
}
