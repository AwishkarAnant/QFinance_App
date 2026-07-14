package com.hotfood.banking.service;

import com.hotfood.banking.entity.Notification;
import com.hotfood.banking.entity.User;
import com.hotfood.banking.exception.ResourceNotFoundException;
import com.hotfood.banking.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public Notification createNotification(User user, String title, String message, String type) {
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .type(type)
                .isRead(false)
                .build();
        return notificationRepository.save(notification);
    }

    public Page<Notification> getNotifications(Long userId, Pageable pageable) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    public void markRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    public void markAllRead(Long userId) {
        Pageable pageable = Pageable.unpaged();
        notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable)
                .forEach(n -> {
                    if (!n.getIsRead()) {
                        n.setIsRead(true);
                        notificationRepository.save(n);
                    }
                });
    }
}
