package com.hotfood.banking.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record OtpVerifyRequest(
        @NotBlank(message = "Email is required") @Email String email,
        @NotBlank(message = "OTP is required") String otp
) {}
