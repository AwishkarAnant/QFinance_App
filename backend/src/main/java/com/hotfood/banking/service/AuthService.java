package com.hotfood.banking.service;

import com.hotfood.banking.dto.request.*;
import com.hotfood.banking.dto.response.AuthResponse;
import com.hotfood.banking.entity.Role;
import com.hotfood.banking.entity.User;
import com.hotfood.banking.entity.UserStatus;
import com.hotfood.banking.exception.BusinessException;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.mapper.UserMapper;
import com.hotfood.banking.repository.UserRepository;
import com.hotfood.banking.security.JwtService;
import com.hotfood.banking.security.TokenBlacklist;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final AccountService accountService;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final TokenBlacklist tokenBlacklist;
    private final OtpService otpService;
    private final AuditService auditService;
    private final NotificationService notificationService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new BusinessException("An account with this email already exists");
        }
        if (userRepository.existsByPhone(request.phone())) {
            throw new BusinessException("An account with this phone number already exists");
        }

        String customerId = "CUST" + String.format("%07d", ThreadLocalRandom.current().nextInt(1, 9_999_999));
        User user = User.builder()
                .customerId(customerId)
                .fullName(request.fullName())
                .email(request.email().toLowerCase())
                .phone(request.phone())
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(Role.CUSTOMER)
                .panNumber(request.panNumber())
                .creditScore(700 + ThreadLocalRandom.current().nextInt(0, 100))
                .status(UserStatus.ACTIVE)
                .failedLoginAttempts(0)
                .build();

        user = userRepository.save(user);
        accountService.createDefaultAccount(user);
        notificationService.createNotification(user, "Welcome to Hot Food Net Banking",
                "Your account has been created successfully. Explore your dashboard to get started.", "INFO");

        log.info("New user registered: customerId={}, email={}", user.getCustomerId(), user.getEmail());
        auditService.recordAction(user, "REGISTER", "User", user.getId().toString(), "New account registration", null);

        String token = jwtService.generateToken(user.getEmail(), user.getRole().name(), user.getId(), false);
        return AuthResponse.of(token, 3_600_000, UserMapper.toResponse(user));
    }

    @Transactional
    public AuthResponse login(LoginRequest request, String ip, String device) {
        User user = userRepository.findByEmail(request.email().toLowerCase()).orElse(null);

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email().toLowerCase(), request.password()));
        } catch (BadCredentialsException ex) {
            if (user != null) {
                user.setFailedLoginAttempts(user.getFailedLoginAttempts() + 1);
                if (user.getFailedLoginAttempts() >= 5) {
                    user.setStatus(UserStatus.LOCKED);
                }
                userRepository.save(user);
            }
            auditService.recordLogin(user, request.email(), ip, device, "FAILED", "Invalid credentials");
            throw ex;
        }

        if (user.getStatus() == UserStatus.LOCKED) {
            auditService.recordLogin(user, request.email(), ip, device, "FAILED", "Account locked");
            throw new BusinessException("Account is locked due to multiple failed login attempts. Contact support.", HttpStatus.FORBIDDEN);
        }

        user.setFailedLoginAttempts(0);
        userRepository.save(user);
        auditService.recordLogin(user, request.email(), ip, device, "SUCCESS", null);
        log.info("User logged in: email={}, rememberMe={}", user.getEmail(), request.rememberMe());

        String token = jwtService.generateToken(user.getEmail(), user.getRole().name(), user.getId(), request.rememberMe());
        long ttl = request.rememberMe() ? 86_400_000L : 3_600_000L;
        return AuthResponse.of(token, ttl, UserMapper.toResponse(user));
    }

    public void logout(String token) {
        tokenBlacklist.blacklist(token);
        log.info("Token blacklisted on logout");
    }

    public record ForgotPasswordResult(String resetToken, String mockOtp) {}

    @Transactional
    public ForgotPasswordResult forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.email().toLowerCase())
                .orElseThrow(() -> new ResourceNotFoundException("No account found with this email"));

        String resetToken = UUID.randomUUID().toString();
        user.setResetToken(resetToken);
        user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        String otp = otpService.generateOtp(user.getEmail());
        log.info("Password reset requested for {}. Mock OTP: {} (would be sent via SMS/email in production)", user.getEmail(), otp);

        return new ForgotPasswordResult(resetToken, otp);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        User user = userRepository.findByResetToken(request.token())
                .orElseThrow(() -> new BusinessException("Invalid or expired reset token"));

        if (user.getResetTokenExpiry() == null || user.getResetTokenExpiry().isBefore(LocalDateTime.now())) {
            throw new BusinessException("Reset token has expired. Please request a new one.");
        }
        if (!otpService.verifyOtp(user.getEmail(), request.otp())) {
            throw new BusinessException("Invalid or expired OTP");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        user.setFailedLoginAttempts(0);
        if (user.getStatus() == UserStatus.LOCKED) {
            user.setStatus(UserStatus.ACTIVE);
        }
        userRepository.save(user);
        log.info("Password reset successfully for user {}", user.getEmail());
        auditService.recordAction(user, "PASSWORD_RESET", "User", user.getId().toString(), "Password reset via forgot-password flow", null);
    }
}
