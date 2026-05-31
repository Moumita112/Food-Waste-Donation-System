package com.foodwaste.donation.controller;

import com.foodwaste.donation.dto.AuthRequest;
import com.foodwaste.donation.dto.AuthResponse;
import com.foodwaste.donation.dto.RegisterRequest;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.UserRole;
import com.foodwaste.donation.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<?> authenticateUser(@Valid @RequestBody AuthRequest authRequest) {
        try {
            AuthResponse authResponse = authService.authenticateUser(authRequest);
            return ResponseEntity.ok(authResponse);
        } catch (RuntimeException e) {
            if ("PENDING_APPROVAL".equals(e.getMessage())) {
                // Return 403 with a special code the frontend can detect
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("error", "PENDING_APPROVAL",
                                "message", "Your NGO account is awaiting admin approval. You will be notified once approved."));
            }
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "AUTH_FAILED", "message", e.getMessage()));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@Valid @RequestBody RegisterRequest registerRequest) {
        try {
            // Guard: no admin self-registration
            if (registerRequest.getRole() == UserRole.ADMIN) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("error", "FORBIDDEN",
                                "message", "Admin accounts cannot be created through registration."));
            }
            authService.registerUser(registerRequest);
            boolean isNgo = registerRequest.getRole() == UserRole.NGO;
            String message = isNgo
                    ? "NGO account created successfully. Please wait for admin approval before logging in."
                    : "Account created successfully. You can now sign in.";
            return ResponseEntity.ok(Map.of(
                    "message", message,
                    "pendingApproval", isNgo
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "REGISTER_FAILED", "message", e.getMessage()));
        }
    }
}