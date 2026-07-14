package com.hotfood.banking.mapper;

import com.hotfood.banking.dto.response.UserResponse;
import com.hotfood.banking.entity.User;

public final class UserMapper {

    private UserMapper() {}

    public static UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getCustomerId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole().name(),
                user.getPanNumber(),
                user.getAadhaarNumber(),
                user.getDateOfBirth(),
                user.getAddressLine1(),
                user.getAddressLine2(),
                user.getCity(),
                user.getState(),
                user.getPincode(),
                user.getPhotoUrl(),
                user.getCreditScore(),
                user.getStatus().name()
        );
    }
}
