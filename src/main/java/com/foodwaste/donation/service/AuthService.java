package com.foodwaste.donation.service;

import com.foodwaste.donation.dto.AuthRequest;
import com.foodwaste.donation.dto.AuthResponse;
import com.foodwaste.donation.dto.RegisterRequest;
import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.UserRole;
import com.foodwaste.donation.security.JwtUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserService userService;

    @Autowired
    private JwtUtils jwtUtils;

    public AuthResponse authenticateUser(AuthRequest authRequest) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            authRequest.getEmail(),
                            authRequest.getPassword()
                    )
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
            User user = (User) authentication.getPrincipal();
            String jwt = jwtUtils.generateToken(user);
            return new AuthResponse(jwt, user.getId(), user.getEmail(),
                    user.getRole().name(), user.getOrganizationName());

        } catch (DisabledException e) {
            // NGO account pending admin approval
            throw new RuntimeException("PENDING_APPROVAL");
        } catch (BadCredentialsException e) {
            throw new RuntimeException("Invalid email or password.");
        }
    }

    public User registerUser(RegisterRequest registerRequest) {
        // Admin accounts are hardcoded — public registration not allowed
        if (registerRequest.getRole() == UserRole.ADMIN) {
            throw new RuntimeException("Admin accounts cannot be created through registration.");
        }

        User user = new User();
        user.setEmail(registerRequest.getEmail());
        user.setPassword(registerRequest.getPassword());
        user.setRole(registerRequest.getRole());
        user.setAddress(registerRequest.getAddress());
        user.setLatitude(registerRequest.getLatitude());
        user.setLongitude(registerRequest.getLongitude());
        user.setOrganizationName(registerRequest.getOrganizationName());
        user.setPhoneNumber(registerRequest.getPhoneNumber());

        // NGOs require admin approval before they can log in
        if (registerRequest.getRole() == UserRole.NGO) {
            user.setApproved(false);
        } else {
            user.setApproved(true);
        }

        return userService.createUser(user);
    }

    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof User) {
            return (User) authentication.getPrincipal();
        }
        throw new RuntimeException("User not authenticated");
    }
}