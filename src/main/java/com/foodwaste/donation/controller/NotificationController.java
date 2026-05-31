package com.foodwaste.donation.controller;

import com.foodwaste.donation.entity.Notification;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.service.AuthService;
import com.foodwaste.donation.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "*", maxAge = 3600)
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private AuthService authService;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @GetMapping
    @PreAuthorize("hasAnyRole('RESTAURANT', 'NGO', 'ADMIN')")
    public ResponseEntity<List<Notification>> getUserNotifications() {
        User currentUser = authService.getCurrentUser();
        List<Notification> notifications = notificationService.getUserNotifications(currentUser);
        return ResponseEntity.ok(notifications);
    }

    @GetMapping("/unread")
    @PreAuthorize("hasAnyRole('RESTAURANT', 'NGO', 'ADMIN')")
    public ResponseEntity<List<Notification>> getUnreadNotifications() {
        User currentUser = authService.getCurrentUser();
        List<Notification> notifications = notificationService.getUnreadNotifications(currentUser);
        return ResponseEntity.ok(notifications);
    }

    @PutMapping("/{id}/read")
    @PreAuthorize("hasAnyRole('RESTAURANT', 'NGO', 'ADMIN')")
    public ResponseEntity<Notification> markAsRead(@PathVariable Long id) {
        Notification notification = notificationService.markAsRead(id);
        
        // Send real-time update
        messagingTemplate.convertAndSend(
                "/topic/notifications/" + notification.getUser().getId(),
                notification
        );
        
        return ResponseEntity.ok(notification);
    }

    @PutMapping("/read-all")
    @PreAuthorize("hasAnyRole('RESTAURANT', 'NGO', 'ADMIN')")
    public ResponseEntity<?> markAllAsRead() {
        User currentUser = authService.getCurrentUser();
        notificationService.markAllAsRead(currentUser);
        
        // Send real-time update
        messagingTemplate.convertAndSend(
                "/topic/notifications/" + currentUser.getId(),
                "all_read"
        );
        
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('RESTAURANT', 'NGO', 'ADMIN')")
    public ResponseEntity<?> deleteNotification(@PathVariable Long id) {
        notificationService.deleteNotification(id);
        return ResponseEntity.ok().build();
    }

    @MessageMapping("/notification")
    public void sendNotification(@Payload Notification notification) {
        // Send real-time notification to specific user
        messagingTemplate.convertAndSend(
                "/topic/notifications/" + notification.getUser().getId(),
                notification
        );
    }
}