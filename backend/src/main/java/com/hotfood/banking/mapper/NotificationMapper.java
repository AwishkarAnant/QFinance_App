package com.hotfood.banking.mapper;

import com.hotfood.banking.dto.response.NotificationResponse;
import com.hotfood.banking.entity.Notification;

public final class NotificationMapper {

    private NotificationMapper() {}

    public static NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(n.getId(), n.getTitle(), n.getMessage(), n.getType(),
                Boolean.TRUE.equals(n.getIsRead()), n.getCreatedAt());
    }
}
