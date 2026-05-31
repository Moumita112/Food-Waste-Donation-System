package com.foodwaste.donation.config;

import com.foodwaste.donation.entity.User;
import com.foodwaste.donation.enums.UserRole;
import com.foodwaste.donation.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds the database with hardcoded accounts on startup.
 *
 *  ADMIN   – admin@demo.com / admin123  (always approved, CANNOT be registered via UI)
 *  Demo Restaurant – restaurant@demo.com / demo123
 *  Demo NGO        – ngo@demo.com / demo123  (pre-approved for demo purposes)
 */
@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {

        // ── Hardcoded Admin (approved = true, immutable via UI) ──────────────
        if (!userRepository.existsByEmail("admin@demo.com")) {
            User admin = new User();
            admin.setEmail("admin@demo.com");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setRole(UserRole.ADMIN);
            admin.setAddress("FoodBridge HQ, New York, NY 10003");
            admin.setLatitude(40.7614);
            admin.setLongitude(-73.9776);
            admin.setOrganizationName("FoodBridge Platform Admin");
            admin.setPhoneNumber("+1-555-0303");
            admin.setApproved(true);   // admins are always approved
            userRepository.save(admin);
        }

        // ── Demo Restaurant (approved = true) ────────────────────────────────
        if (!userRepository.existsByEmail("restaurant@demo.com")) {
            User restaurant = new User();
            restaurant.setEmail("restaurant@demo.com");
            restaurant.setPassword(passwordEncoder.encode("demo123"));
            restaurant.setRole(UserRole.RESTAURANT);
            restaurant.setAddress("123 Main Street, New York, NY 10001");
            restaurant.setLatitude(40.7128);
            restaurant.setLongitude(-74.0060);
            restaurant.setOrganizationName("Bella Italia Restaurant");
            restaurant.setPhoneNumber("+1-555-0101");
            restaurant.setApproved(true);
            userRepository.save(restaurant);
        }

        // ── Demo NGO (pre-approved for demo purposes) ────────────────────────
        if (!userRepository.existsByEmail("ngo@demo.com")) {
            User ngo = new User();
            ngo.setEmail("ngo@demo.com");
            ngo.setPassword(passwordEncoder.encode("demo123"));
            ngo.setRole(UserRole.NGO);
            ngo.setAddress("456 Charity Avenue, New York, NY 10002");
            ngo.setLatitude(40.7580);
            ngo.setLongitude(-73.9855);
            ngo.setOrganizationName("Community Aid Foundation");
            ngo.setPhoneNumber("+1-555-0202");
            ngo.setApproved(true);   // pre-approved so demo works out-of-the-box
            userRepository.save(ngo);
        }
    }
}
