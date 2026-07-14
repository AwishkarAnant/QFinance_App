package com.hotfood.banking.service;

import com.hotfood.banking.dto.request.ChangePasswordRequest;
import com.hotfood.banking.dto.request.ProfileUpdateRequest;
import com.hotfood.banking.entity.User;
import com.hotfood.banking.exception.BusinessException;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProfileService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private static final Path UPLOAD_DIR = Path.of("uploads", "profile-photos");

    @Transactional
    public User updateProfile(Long userId, ProfileUpdateRequest request) {
        User user = userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setFullName(request.fullName());
        user.setAddressLine1(request.addressLine1());
        user.setAddressLine2(request.addressLine2());
        user.setCity(request.city());
        user.setState(request.state());
        user.setPincode(request.pincode());
        log.info("Profile updated for user {}", userId);
        return userRepository.save(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        log.info("Password changed for user {}", userId);
    }

    @Transactional
    public User uploadPhoto(Long userId, MultipartFile file) {
        User user = userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (file.isEmpty()) {
            throw new BusinessException("Uploaded file is empty");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new BusinessException("Only image files are allowed");
        }
        try {
            Files.createDirectories(UPLOAD_DIR);
            String extension = getExtension(file.getOriginalFilename());
            String filename = "user-" + userId + "-" + UUID.randomUUID() + extension;
            Path target = UPLOAD_DIR.resolve(filename);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            user.setPhotoUrl("/uploads/profile-photos/" + filename);
            log.info("Profile photo uploaded for user {}: {}", userId, filename);
            return userRepository.save(user);
        } catch (IOException e) {
            log.error("Failed to store profile photo for user {}", userId, e);
            throw new BusinessException("Failed to upload photo");
        }
    }

    private String getExtension(String originalFilename) {
        if (originalFilename == null || !originalFilename.contains(".")) return "";
        return originalFilename.substring(originalFilename.lastIndexOf('.'));
    }
}
