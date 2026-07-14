package com.hotfood.banking.dto.response;

import java.time.LocalDate;

public record UserResponse(
        Long id,
        String customerId,
        String fullName,
        String email,
        String phone,
        String role,
        String panNumber,
        String aadhaarNumber,
        LocalDate dateOfBirth,
        String addressLine1,
        String addressLine2,
        String city,
        String state,
        String pincode,
        String photoUrl,
        Integer creditScore,
        String status
) {}
