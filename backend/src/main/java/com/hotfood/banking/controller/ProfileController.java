package com.hotfood.banking.controller;

import com.hotfood.banking.dto.request.ChangePasswordRequest;
import com.hotfood.banking.dto.request.ProfileUpdateRequest;
import com.hotfood.banking.dto.response.UserResponse;
import com.hotfood.banking.mapper.UserMapper;
import com.hotfood.banking.security.UserPrincipal;
import com.hotfood.banking.service.ProfileService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
@Tag(name = "Profile", description = "Customer profile, photo upload and security settings")
public class ProfileController {

    private final ProfileService profileService;

    @PutMapping
    public ResponseEntity<UserResponse> update(@AuthenticationPrincipal UserPrincipal principal,
                                                @Valid @RequestBody ProfileUpdateRequest request) {
        return ResponseEntity.ok(UserMapper.toResponse(profileService.updateProfile(principal.getId(), request)));
    }

    @PostMapping(value = "/photo", consumes = "multipart/form-data")
    public ResponseEntity<UserResponse> uploadPhoto(@AuthenticationPrincipal UserPrincipal principal,
                                                      @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(UserMapper.toResponse(profileService.uploadPhoto(principal.getId(), file)));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(@AuthenticationPrincipal UserPrincipal principal,
                                                                @Valid @RequestBody ChangePasswordRequest request) {
        profileService.changePassword(principal.getId(), request);
        return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
    }
}
