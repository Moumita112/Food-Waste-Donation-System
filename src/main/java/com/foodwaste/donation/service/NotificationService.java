package com.foodwaste.donation.service;

import com.foodwaste.donation.entity.Notification;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    public Notification createNotification(User user, String message, String notificationType, Long relatedEntityId) {
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setMessage(message);
        notification.setNotificationType(notificationType);
        notification.setRelatedEntityId(relatedEntityId);
        
        Notification savedNotification = notificationRepository.save(notification);
        
        // Send real-time notification
        messagingTemplate.convertAndSend(
                "/topic/notifications/" + user.getId(),
                savedNotification
        );
        
        return savedNotification;
    }

    public List<Notification> getUserNotifications(User user) {
        return notificationRepository.findByUserOrderByCreatedAtDesc(user);
    }

    public List<Notification> getUnreadNotifications(User user) {
        return notificationRepository.findByUserAndIsRead(user, false);
    }

    public Notification markAsRead(Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new RuntimeException("Notification not found"));
        
        notification.setIsRead(true);
        Notification savedNotification = notificationRepository.save(notification);
        
        // Send real-time update
        messagingTemplate.convertAndSend(
                "/topic/notifications/" + notification.getUser().getId(),
                savedNotification
        );
        
        return savedNotification;
    }

    public void markAllAsRead(User user) {
        List<Notification> unreadNotifications = getUnreadNotifications(user);
        unreadNotifications.forEach(notification -> notification.setIsRead(true));
        notificationRepository.saveAll(unreadNotifications);
        
        // Send real-time update
        messagingTemplate.convertAndSend(
                "/topic/notifications/" + user.getId(),
                "all_read"
        );
    }

    public void deleteNotification(Long notificationId) {
        notificationRepository.deleteById(notificationId);
    }
}