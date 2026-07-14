package com.hotfood.banking.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileUpdateRequest(
        @NotBlank @Size(min = 3, max = 120) String fullName,
        String addressLine1,
        String addressLine2,
        String city,
        String state,
        String pincode
) {}
